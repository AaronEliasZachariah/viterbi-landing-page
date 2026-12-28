// Loads and checks blog/posts/*.md. blog/build.mjs and guides/build.mjs both use this file,
// so they always agree on which blog pages belong in the sitemap.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { escape } from './markdown.mjs';

export const origin = 'https://viterbi-ink.app';
const folder = new URL('posts/', import.meta.url);
const required = ['title', 'description', 'target_query', 'date', 'updated', 'image', 'image_alt'];
const optional = ['seo_title', 'related', 'faq'];

// The small part of YAML that posts need: `key: value`, quoted values, values wrapped over several
// lines, `|` and `>` blocks, and lists of values or of key/value pairs. A colon inside a value is
// fine without quotes. `fail(message, line)` must throw.
export function parseFrontMatter(text, fail) {
  const lines = text.split('\n');
  const key = /^([A-Za-z_][\w-]*):(?: +(.*))?$/;
  const dash = /^ *-(?: |$)/;
  const depth = line => line.search(/\S/);
  let at = 0;

  const skip = () => { while (at < lines.length && /^\s*(?:#.*)?$/.test(lines[at])) at++; };
  const more = () => { skip(); return at < lines.length; };

  // Every line that is indented further than the key it belongs to.
  function wrapped(indent) {
    const found = [];
    while (at < lines.length && (!lines[at].trim() || depth(lines[at]) > indent)) found.push(lines[at++]);
    while (found.length && !found.at(-1).trim()) found.pop();
    return found;
  }

  function unquote(text, line) {
    if (text[0] === '[') {
      if (!text.endsWith(']')) fail('close the list with ]', line);
      return text.slice(1, -1).split(',').map(item => unquote(item.trim(), line)).filter(Boolean);
    }
    if (text[0] !== '"' && text[0] !== "'") return text;
    const inside = text.match(text[0] === '"' ? /^"((?:[^"\\]|\\.)*)"$/ : /^'((?:[^']|'')*)'$/);
    if (!inside) fail('put the quotes around the whole value, or leave them out', line);
    return text[0] === '"' ? inside[1].replace(/\\(.)/g, '$1') : inside[1].replaceAll("''", "'");
  }

  function value(first, indent) {
    const line = at;
    const rest = wrapped(indent);
    if (/^[|>][+-]?$/.test(first)) {
      const margin = Math.min(...rest.filter(l => l.trim()).map(depth));
      return rest.map(l => l.slice(margin)).join('\n');
    }
    return unquote([first, ...rest.map(l => l.trim())].filter(Boolean).join(' ').trim(), line);
  }

  function list(indent) {
    const items = [];
    while (more() && depth(lines[at]) === indent && dash.test(lines[at])) {
      const item = lines[at].replace('-', ' ');
      if (key.test(item.trim())) {
        lines[at] = item;
        items.push(map(depth(item)));
      } else {
        at++;
        items.push(value(item.trim(), indent));
      }
    }
    return items;
  }

  function map(indent) {
    const result = {};
    while (more() && depth(lines[at]) === indent && !dash.test(lines[at])) {
      const pair = lines[at++].trim().match(key);
      if (!pair) fail('expected "name: value"', at);
      const [, name, first = ''] = pair;
      if (Object.hasOwn(result, name)) fail(`"${name}" appears twice`, at);
      const isList = !first && more() && dash.test(lines[at]) && depth(lines[at]) >= indent;
      result[name] = isList ? list(depth(lines[at])) : value(first, indent);
    }
    return result;
  }

  const tab = lines.findIndex(line => /^ *\t/.test(line));
  if (tab >= 0) fail('indent with spaces, not tabs', tab + 1);
  const result = map(0);
  if (more()) fail('unexpected indentation or list item', at + 1);
  return result;
}

function load(filename) {
  const file = 'blog/posts/' + filename;
  const slug = filename.slice(0, -3);
  const fail = message => { throw new Error(`${file}: ${message}`); };
  const source = readFileSync(new URL(filename, folder), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug === 'index') fail('name the file after its URL, such as my-first-post.md');
  const parts = source.match(/^--- *\n([^]*?)\n--- *(?:\n([^]*))?$/);
  if (!parts) fail('start the post with front matter between two --- lines');
  const post = parseFrontMatter(parts[1], (message, line) => { throw new Error(`${file}:${line + 1}: ${message}`); });

  for (const name of Object.keys(post)) {
    if (![...required, ...optional].includes(name)) fail(`unknown front matter field "${name}"`);
  }
  for (const name of [...required, 'seo_title']) {
    if (name === 'seo_title' && !Object.hasOwn(post, name)) continue;
    if (typeof post[name] !== 'string' || !post[name].trim()) fail(`"${name}" needs a value`);
    post[name] = post[name].replace(/\s+/g, ' ').trim();
  }
  for (const name of ['date', 'updated']) {
    const date = new Date(post[name] + 'T00:00:00Z');
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== post[name]) fail(`"${name}" must be a real date written as YYYY-MM-DD`);
  }
  if (post.updated < post.date) fail('"updated" is earlier than "date"');
  if (!post.image.startsWith('/media/') || !existsSync(new URL('../public' + post.image, import.meta.url))) {
    fail(`"image" must be a file under public/media, written as /media/...: ${post.image}`);
  }
  const faq = post.faq || [];
  if (!Array.isArray(faq) || faq.some(item => !item.q?.trim?.() || !item.a?.trim?.() || Object.keys(item).length !== 2)) {
    fail('"faq" must be a list where every entry has a q and an a');
  }
  if (post.related !== undefined && !Array.isArray(post.related)) fail('"related" must be a list of guide paths');
  return {...post, faq, slug, file, source, body: parts[2] || '', url: origin + '/blog/' + slug};
}

// Newest first.
export function loadPosts() {
  return readdirSync(folder).filter(name => name.endsWith('.md')).map(load)
    .sort((a, b) => b.date.localeCompare(a.date) || b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug));
}

export const lastUpdated = posts => posts.map(post => post.updated).sort().at(-1);

export function sitemapEntries(posts) {
  const entry = (url, lastmod, image) => ['  <url>', `    <loc>${url}</loc>`, `    <lastmod>${lastmod}</lastmod>`,
    ...(image ? [`    <image:image><image:loc>${escape(origin + image)}</image:loc></image:image>`] : []), '  </url>'].join('\n');
  return [entry(origin + '/blog/', lastUpdated(posts)), ...posts.map(post => entry(post.url, post.updated, post.image))];
}
