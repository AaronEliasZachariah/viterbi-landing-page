// node blog/build.mjs [--check]
// Builds the blog, its RSS feed, llms.txt and the blog part of the sitemap from blog/posts/*.md.
// Run it from any directory, after guides/build.mjs, and commit the output alongside the source.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { escape, plain, render } from './markdown.mjs';
import { lastUpdated, loadPosts, origin, sitemapEntries } from './posts.mjs';

const root = new URL('../public/', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n');
const check = process.argv.includes('--check');
const guides = JSON.parse(read('../guides/content.json'));
const home = read('index.html');
const posts = loadPosts();
const output = new Map();

const blogURL = origin + '/blog/';
const blogTitle = 'Viterbi Ink blog: infinite canvas notes on Android';
const blogDescription = 'Notes from the developer of Viterbi Ink on infinite canvas apps, infinite zoom and handwritten study notes on Android phones and tablets.';
const author = {'@type': 'Person', name: 'Aaron Elias Zachariah', description: 'Developer of Viterbi Ink'};
const publisher = {'@type': 'Organization', name: 'Audens Labs'};

// Use the same brand, store link and navigation as the homepage and guides. Blog pages sit one
// folder down, so the homepage's relative links have to start from the root.
function homePart(pattern) {
  const match = home.match(pattern);
  assert.ok(match, 'Missing shared homepage component ' + pattern);
  return match[0].replace('href="#top"', 'href="/"').replaceAll('href="#', 'href="/#')
    .replace(/(href|src)="(?![/#]|[a-z]+:)(?:\.\/)?/g, '$1="/');
}
const header = homePart(/<header class="mast[^]*?<\/header>/);
const footer = homePart(/<footer class="footer[^]*?<\/footer>/);
const storeButton = homePart(/<a class="install"[^]*?<\/a>/);
const install = campaign => storeButton.replace(/href="([^"]+)"/, (_, store) =>
  `href="${store}&amp;referrer=utm_source%3Dblog%26utm_medium%3Dseo%26utm_campaign%3D${campaign}"`);

// The guides describe the same app, so take its details from the homepage too.
const {image: _image, screenshot: _screenshot, ...app} =
  JSON.parse(home.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]).mainEntity;

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function day(date) {
  const [year, month, dayOfMonth] = date.split('-').map(Number);
  return `<time datetime="${date}">${dayOfMonth} ${months[month - 1]} ${year}</time>`;
}

// Width and height keep the page from jumping while a WebP image loads.
function dimensions(src) {
  const bytes = readFileSync(new URL('.' + src, root));
  if (bytes.toString('latin1', 0, 4) + bytes.toString('latin1', 8, 12) !== 'RIFFWEBP') return '';
  const format = bytes.toString('latin1', 12, 16);
  const packed = bytes.readUInt32LE(21);
  const [width, height] = format === 'VP8X' ? [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1]
    : format === 'VP8L' ? [(packed & 0x3fff) + 1, (packed >>> 14 & 0x3fff) + 1]
    : [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  return ` width="${width}" height="${height}"`;
}

function picture(src, alt, fail, loading = 'loading="lazy"') {
  const exists = file => existsSync(new URL('.' + file, root));
  if (!src.startsWith('/media/') || !exists(src)) fail(`images must be files under public/media, written as /media/...: ${src}`);
  const small = src.replace(/-1600\.webp$/, '-768.webp');
  const srcset = small !== src && exists(small)
    ? ` srcset="${small} 768w, ${src} 1600w" sizes="(min-width: 1100px) 900px, (min-width: 700px) 620px, 92vw"` : '';
  return `<img src="${escape(src)}"${srcset}${dimensions(src)} alt="${escape(alt)}" ${loading}>`;
}

const breadcrumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({'@type': 'ListItem', position: i + 1, name, item})),
});

function page({title, heading, description, url, type, meta = '', image, alt, graph, main}) {
  const data = JSON.stringify({'@context': 'https://schema.org', '@graph': graph}, null, 2).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="en-AU">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0d192e">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Viterbi Ink">
  <meta property="og:title" content="${escape(heading)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${escape(origin + image)}">
  <meta property="og:image:alt" content="${escape(alt)}">${meta}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${escape(origin + image)}">
  <meta name="twitter:image:alt" content="${escape(alt)}">
  <script type="application/ld+json">${data}</script>
  <link rel="icon" href="/media/app-icon.webp" type="image/webp">
  <link rel="alternate" type="application/rss+xml" title="Viterbi Ink blog" href="/blog/feed.xml">
  <link rel="preload" href="/fonts/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/theme.css">
  <link rel="stylesheet" href="/notebook.css">
  <link rel="stylesheet" href="/guides.css">
  <link rel="stylesheet" href="/blog.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  ${header}
  <main id="main">
${main}
  </main>
  ${footer}
</body>
</html>
`;
}

// The rendered parts of a post, shared by its page and the RSS feed.
function content(post) {
  const fail = message => { throw new Error(`${post.file}: ${message}`); };
  const options = {
    image: (src, alt) => picture(src, alt, fail),
    fail,
    ids: ['top', 'main', 'creator', 'post-title', 'faq', 'try', 'related'],
  };
  const lead = `<figure>${picture(post.image, post.image_alt, fail, 'fetchpriority="high"')}</figure>\n`;
  const related = (post.related || ['/infinite-canvas-android', '/infinite-zoom']).map(path => {
    const guide = guides.find(g => '/' + g.slug === path);
    if (guide) return guide;
    const article = posts.find(p => '/blog/' + p.slug === path && p !== post);
    if (!article) fail(`"related" must point to a guide or another blog post: ${path}`);
    return {slug: 'blog/' + article.slug, label: article.title};
  });
  if (related.length < 2 || related.length > 3) fail('"related" needs 2 or 3 links');
  return {
    // The opening answers the question, so the main image waits until just before the first heading.
    body: render(post.body, options).replace(/(?=<h2 )|$/, () => lead),
    faq: post.faq.map(({q, a}) => ({q, html: render(a, options)})),
    related,
  };
}

function postPage(post, {body, faq, related}) {
  const questions = faq.length ? `
        <section class="questions" aria-labelledby="faq">
          <h2 id="faq">Common questions</h2>
${faq.map(({q, html}) => `          <details><summary>${escape(q)}</summary>${html}</details>`).join('\n')}
        </section>` : '';
  return page({
    title: post.seo_title || post.title + ' | Viterbi Ink',
    heading: post.title,
    description: post.description,
    url: post.url,
    type: 'article',
    meta: `
  <meta property="article:published_time" content="${post.date}">
  <meta property="article:modified_time" content="${post.updated}">`,
    image: post.image,
    alt: post.image_alt,
    graph: [
      {
        '@type': 'Article',
        '@id': post.url + '#article',
        headline: post.title,
        description: post.description,
        image: origin + post.image,
        datePublished: post.date,
        dateModified: post.updated,
        inLanguage: 'en-AU',
        author,
        publisher,
        mainEntityOfPage: {'@type': 'WebPage', '@id': post.url},
        about: {'@id': app['@id']},
      },
      ...(faq.length ? [{
        '@type': 'FAQPage',
        '@id': post.url + '#faq',
        mainEntity: faq.map(({q, html}) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: plain(html)}})),
      }] : []),
      breadcrumbs(['Home', origin + '/'], ['Blog', blogURL], [post.title, post.url]),
      app,
    ],
    main: `    <article aria-labelledby="post-title">
      <div class="hero">
        <header class="post-column post-head">
          <a class="guide-back" href="/blog/"><span aria-hidden="true">←</span> All posts</a>
          <h1 id="post-title">${escape(post.title)}</h1>
          <p class="post-meta">By Aaron Elias Zachariah, developer of Viterbi Ink</p>
          <p class="post-meta"><span>Published ${day(post.date)}</span> · <span>Updated ${day(post.updated)}</span></p>
        </header>
      </div>
      <div class="post-column post-body">
${body}
      </div>
      <div class="post-column post-end">${questions}
        <aside class="post-cta" aria-labelledby="try">
          <h2 id="try">Try Viterbi Ink</h2>
          <p>Free on Google Play for Android phones and tablets, with no ads. It works offline and is in early access.</p>
          ${install(post.slug)}
        </aside>
        <nav class="guide-index" aria-labelledby="related">
          <h2 id="related">${related.some(g => g.slug.startsWith('blog/')) ? 'Related reading' : 'Related guides'}</h2>
          <ul>
${related.map(g => `            <li><a href="/${g.slug}">${escape(g.label)} <span aria-hidden="true">→</span></a></li>`).join('\n')}
          </ul>
        </nav>
      </div>
    </article>`,
  });
}

function indexPage() {
  const items = posts.map(post => `        <li>
          <p class="post-meta">${day(post.date)}</p>
          <h2><a href="/blog/${post.slug}">${escape(post.title)}</a></h2>
          <p>${escape(post.description)}</p>
        </li>`);
  return page({
    title: blogTitle,
    heading: blogTitle,
    description: blogDescription,
    url: blogURL,
    type: 'website',
    image: posts[0].image,
    alt: posts[0].image_alt,
    graph: [
      {
        '@type': 'Blog',
        '@id': blogURL + '#blog',
        name: blogTitle,
        description: blogDescription,
        url: blogURL,
        inLanguage: 'en-AU',
        publisher,
        about: {'@id': app['@id']},
        blogPost: posts.map(post => ({
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.description,
          url: post.url,
          image: origin + post.image,
          datePublished: post.date,
          dateModified: post.updated,
          author,
        })),
      },
      breadcrumbs(['Home', origin + '/'], ['Blog', blogURL]),
      app,
    ],
    main: `    <section class="hero" aria-labelledby="blog-title">
      <div class="post-column post-head">
        <h1 id="blog-title">Viterbi Ink blog: <span>infinite canvas</span> notes on Android</h1>
        <p>${escape(blogDescription)}</p>
        ${install('blog-index')}
      </div>
    </section>
    <section class="post-column" aria-label="Posts">
      <ul class="post-list">
${items.join('\n')}
      </ul>
    </section>`,
  });
}

function feed(contents) {
  const time = date => new Date(date + 'T00:00:00Z').toUTCString();
  // Feed readers show posts on other sites, so every link and image needs its full address.
  const absolute = (html, url) => html.replace(/ srcset="[^"]*" sizes="[^"]*"/g, '')
    .replace(/(href|src)="\//g, `$1="${origin}/`).replaceAll('href="#', `href="${url}#`);
  const items = posts.map(post => {
    const {body, faq} = contents.get(post);
    const questions = faq.length ? '\n<h2>Common questions</h2>\n' + faq.map(({q, html}) => `<h3>${escape(q)}</h3>\n${html}`).join('\n') : '';
    return `    <item>
      <title>${escape(post.title)}</title>
      <link>${post.url}</link>
      <guid isPermaLink="true">${post.url}</guid>
      <pubDate>${time(post.date)}</pubDate>
      <dc:creator>${author.name}</dc:creator>
      <description>${escape(post.description)}</description>
      <content:encoded><![CDATA[${absolute(body + questions, post.url).replaceAll(']]>', ']]]]><![CDATA[>')}]]></content:encoded>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${blogTitle}</title>
    <link>${blogURL}</link>
    <atom:link href="${blogURL}feed.xml" rel="self" type="application/rss+xml"/>
    <description>${blogDescription}</description>
    <language>en-au</language>
    <lastBuildDate>${time(lastUpdated(posts))}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>
`;
}

// Every claim here has to be listed under "Live" in marketing/blog/facts.md.
const llms = `# Viterbi Ink

> Viterbi Ink is a free Android app for handwritten notes, mindmaps and PDFs on a true infinite canvas with true infinite zoom. It has no ads and is in early access. The Google Play title is "Viterbi: Infinite Canvas Notes" and the developer is Audens Labs.

- Works on Android phones and tablets, and is optimised for the S Pen and Samsung Galaxy tablets.
- Stroke thickness adapts as you zoom, so you don't change pen size to add fine detail to a mindmap.
- Put PDFs on the canvas and drag clips out of them. Each clip links back to its exact spot in the PDF.
- Keep a document open side by side with the canvas.
- Works offline, and canvases stay on the device.
- Low-latency vector ink with pressure-aware brushes.

## Website

- [Viterbi Ink homepage](${origin}/): what the app does, with screenshots, reviews and the Google Play link.

## Guides

${guides.map(g => `- [${g.label}](${origin}/${g.slug}): ${g.description}`).join('\n')}

## Blog

- [${blogTitle}](${blogURL}): every post, newest first.
${posts.map(post => `- [${post.title}](${post.url}): ${post.description}`).join('\n')}
`;

const contents = new Map(posts.map(post => [post, content(post)]));
for (const post of posts) output.set(`blog/${post.slug}.html`, postPage(post, contents.get(post)));
output.set('blog/index.html', indexPage());
output.set('blog/feed.xml', feed(contents));
output.set('llms.txt', llms);
// guides/build.mjs writes the whole sitemap, including these same entries. Refresh only the blog's here.
output.set('sitemap.xml', read('sitemap.xml')
  .replace(/  <url>\n    <loc>https:\/\/viterbi-ink\.app\/blog\/[^]*?<\/url>\n/g, '')
  .replace('</urlset>', () => sitemapEntries(posts).join('\n') + '\n</urlset>'));

const problems = [];
if (!check) mkdirSync(new URL('blog/', root), {recursive: true});
for (const [file, text] of output) {
  const path = new URL(file, root);
  if (!check) writeFileSync(path, text);
  else if (!existsSync(path)) problems.push(`public/${file} is missing. Run node blog/build.mjs`);
  else if (read(file) !== text) problems.push(`public/${file} is stale. Run node blog/build.mjs`);
}
for (const name of existsSync(new URL('blog/', root)) ? readdirSync(new URL('blog/', root)) : []) {
  if (name.endsWith('.html') && !output.has('blog/' + name)) problems.push(`public/blog/${name} has no post in blog/posts. Delete the page or restore the post`);
}

// Wording the site never uses. A phrase still counts if a line break or bold text splits it.
const phrases = ['no account', 'without an account', 'no sign-up', 'without signing', 'beta', 'game-changer', 'game changer',
  'seamless', 'unlock', 'revolutionise', 'revolutionize', 'never lose'];
const rules = [
  ['an em dash', /—|&(?:amp;)?(?:mdash|#8212|#x2014);/gi],
  ['an en dash used as a dash', /\s(?:–|&(?:amp;)?(?:ndash|#8211|#x2013);)\s/gi],
  ...phrases.map(phrase => [`"${phrase}"`, new RegExp(String.raw`\b` + phrase.replaceAll(' ', String.raw`(?:\s|<[^>]*>|[*_])+`), 'gi')]),
];
const wording = [...posts.map(post => [post.file, post.source]), ...[...output].filter(([file]) => file !== 'sitemap.xml').map(([file, text]) => ['public/' + file, text])];
for (const [file, text] of wording) {
  for (const [label, pattern] of rules) {
    for (const {index, 0: match} of text.matchAll(pattern)) {
      const line = text.slice(0, index).split('\n').length;
      const near = text.slice(Math.max(0, index - 30), index + match.length + 30).replace(/\s+/g, ' ').trim();
      problems.push(`${file}:${line} contains ${label}: ...${near}...`);
    }
  }
}

for (const problem of problems) console.error(problem);
if (check && problems.length) {
  console.error(`Blog check failed: ${problems.length} problem${problems.length === 1 ? '' : 's'}.`);
  process.exitCode = 1;
} else console.log(`${check ? 'Checked' : 'Built'} ${posts.length} blog post${posts.length === 1 ? '' : 's'}, the index, feed.xml, llms.txt and the sitemap.`);
