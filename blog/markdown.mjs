// A small Markdown renderer for blog posts: h2 and h3, paragraphs, bold, italic, inline code, links,
// images, lists, blockquotes, rules and tables. HTML in a post is escaped, so it shows up as text.
// Syntax it can't render stops the build instead of publishing something broken.

export const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// The words a reader sees in rendered HTML.
export const plain = html => html.replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>')
  .replaceAll('&quot;', '"').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

const ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])( +|$)(.*)$/;
const RULE = /^ {0,3}([-*_])(?: *\1){2,} *$/;
const TARGET = String.raw`\(\s*((?:[^()\s]|\([^()\s]*\))+)(?:\s+(?:"([^"]*)"|'([^']*)'))?\s*\)`;
const LINK = new RegExp(String.raw`\[([^\[\]]*)\]` + TARGET, 'g');
const IMAGE = new RegExp(String.raw`!\[([^\[\]]*)\]` + TARGET, 'g');
const DIVIDER = /^ *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/;
const startsTable = (lines, i) => lines[i].includes('|') && lines[i + 1]?.includes('|') && DIVIDER.test(lines[i + 1]);

// Can this line end the paragraph above it without a blank line in between?
function startsBlock(lines, i) {
  const line = lines[i];
  const item = line.match(ITEM);
  return /^(?:#{1,6} | {0,3}>| {0,3}(?:```|~~~))/.test(line) || RULE.test(line) || startsTable(lines, i) ||
    Boolean(item && item[4] && (!/\d/.test(item[2]) || parseInt(item[2]) === 1));
}

// `image(src, alt)` returns the <img> tag. `ids` holds the ids the page already uses.
export function render(markdown, {image, fail, ids = []}) {
  const used = new Set(ids);
  let section = '';

  function heading(level, text) {
    if (level !== 2 && level !== 3) fail(`use ## or ### for headings (the title is the h1): "${text}"`);
    const html = inline(text);
    section = plain(html);
    const base = section.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f'’]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    let id = base;
    for (let n = 2; used.has(id); n++) id = base + '-' + n;
    used.add(id);
    return `<h${level} id="${id}">${html}</h${level}>`;
  }

  function inline(text) {
    // Set finished HTML aside so later steps can't touch it, then put it back at the end.
    const kept = [];
    const keep = html => '\uE000' + (kept.push(html) - 1) + '\uE001';
    const restore = html => {
      while (html.includes('\uE000')) html = html.replace(/\uE000(\d+)\uE001/g, (_, i) => kept[i]);
      return html;
    };
    const links = text => text.replace(LINK, (_, label, href, double, single) => {
      // A relative link would point inside /blog/, so ask for the full path.
      if (!/^(?:https?:\/\/|mailto:|\/|#)/.test(href)) fail(`start links with https://, mailto:, / or #: ${href}`);
      const title = double ?? single;
      return keep(`<a href="${escape(href.replaceAll('&amp;', '&'))}"${title ? ` title="${escape(title)}"` : ''}>`) + label + keep('</a>');
    });
    const format = text => escape(links(text))
      .replace(/\*\*(?=\S)((?:[^*]|\*[^*]+\*)+?)(?<=\S)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(?=\S)([^*]+?)(?<=\S)\*/g, '<em>$1</em>')
      .replace(/(?<![\p{L}\p{N}_])__(?=\S)([^]+?)(?<=\S)__(?![\p{L}\p{N}_])/gu, '<strong>$1</strong>')
      .replace(/(?<![\p{L}\p{N}_])_(?=\S)([^]+?)(?<=\S)_(?![\p{L}\p{N}_])/gu, '<em>$1</em>');

    return restore(format(text
      .replace(/(?<![\\`])(`+)(?!`)([^]*?[^`])\1(?!`)/g, (_, ticks, code) =>
        keep('<code>' + escape(code.replace(/\s+/g, ' ').replace(/^ (.*[^ ].*) $/, '$1')) + '</code>'))
      .replace(/\\([!-/:-@[-`{-~])/g, (_, character) => keep(escape(character)))
      .replace(IMAGE, (_, alt, src, double, single) => {
        const words = plain(restore(escape(alt)));
        if (!words) fail('describe the image in its alt text: ' + src);
        const caption = double ?? single;
        return keep(`<figure>${image(restore(src), words)}${caption ? `<figcaption>${format(caption)}</figcaption>` : ''}</figure>`);
      })));
  }

  function paragraph(text) {
    const html = inline(text);
    if (!html.includes('<figure>')) return `<p>${html}</p>`;
    if (html.replace(/<figure>[^]*?<\/figure>/g, '').trim()) fail('put each image in its own paragraph: ' + text);
    return html;
  }

  function table(lines) {
    const cells = line => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
      .split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll('\\|', '|'));
    const [head, divider, ...rows] = lines.map(cells);
    const align = divider.map(cell => cell.endsWith(':') ? ` style="text-align: ${cell.startsWith(':') ? 'center' : 'right'}"` : '');
    for (const row of [divider, ...rows]) {
      if (row.length !== head.length) fail(`this table row has ${row.length} cells but the header has ${head.length}: ${row.join(' | ')}`);
    }
    const line = (row, tag) => '<tr>' + row.map((cell, i) => `<${tag}${align[i]}>${inline(cell)}</${tag.split(' ')[0]}>`).join('') + '</tr>';
    return `<div class="table-scroll" role="region" aria-label="${escape('Table: ' + section)}" tabindex="0">
<table>
<thead>${line(head, 'th scope="col"')}</thead>
<tbody>
${rows.map(row => line(row, 'td')).join('\n')}
</tbody>
</table>
</div>`;
  }

  // Reads one list from line i. Returns its HTML and the index of the line after it.
  function list(lines, i) {
    const marker = lines[i].match(ITEM)[2];
    const items = [];
    let loose = false;
    while (i < lines.length) {
      const item = lines[i].match(ITEM);
      if (!item || item[2].at(-1) !== marker.at(-1) || RULE.test(lines[i])) break;
      const content = [item[4]];
      const margin = item[1].length + item[2].length + (item[3].length || 1);
      for (i++; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) content.push('');
        else if (line.search(/\S/) >= margin) content.push(line.slice(margin));
        else if (content.at(-1) && !startsBlock(lines, i) && !ITEM.test(line)) content.push(line.trim());
        else break;
      }
      const spaced = content.at(-1) === '';
      while (content.at(-1) === '') content.pop();
      if (content.includes('') || (spaced && lines[i]?.match(ITEM)?.[2].at(-1) === marker.at(-1))) loose = true;
      items.push(content);
    }
    const start = parseInt(marker);
    const tag = Number.isNaN(start) ? 'ul' : 'ol';
    const html = items.map(content => {
      const inner = blocks(content);
      return '<li>' + (loose ? inner : inner.replace(/^<p>([^]*?)<\/p>/, '$1')) + '</li>';
    });
    return [`<${tag}${tag === 'ol' && start !== 1 ? ` start="${start}"` : ''}>\n${html.join('\n')}\n</${tag}>`, i];
  }

  function blocks(lines) {
    const out = [];
    let i = 0;
    const take = more => {
      const from = i++;
      while (i < lines.length && lines[i].trim() && more(i)) i++;
      return lines.slice(from, i);
    };
    while (i < lines.length) {
      const line = lines[i];
      const title = line.match(/^(#{1,6}) +(.+?)(?: +#+)? *$/);
      if (!line.trim()) i++;
      else if (/^ {0,3}(?:```|~~~)/.test(line)) fail('fenced code blocks are not supported: ' + line);
      else if (title) { out.push(heading(title[1].length, title[2])); i++; }
      else if (RULE.test(line)) { out.push('<hr>'); i++; }
      else if (/^ {0,3}>/.test(line)) {
        const quote = take(n => /^ {0,3}>/.test(lines[n]) || !startsBlock(lines, n));
        out.push('<blockquote>\n' + blocks(quote.map(l => l.replace(/^ {0,3}> ?/, ''))) + '\n</blockquote>');
      }
      else if (startsTable(lines, i)) out.push(table(take(n => lines[n].includes('|'))));
      else if (ITEM.test(line)) {
        const [html, next] = list(lines, i);
        out.push(html);
        i = next;
      }
      else out.push(paragraph(take(n => !startsBlock(lines, n)).map(l => l.trim()).join('\n')));
    }
    return out.join('\n');
  }

  return blocks(markdown.replaceAll('\t', '    ').split('\n'));
}
