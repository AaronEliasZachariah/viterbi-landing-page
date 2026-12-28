// Run with Node from any directory. Commit the static output alongside the source.
import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { loadPosts, sitemapEntries } from '../blog/posts.mjs';

const origin = 'https://viterbi-ink.app';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const guides = JSON.parse(read('content.json'));
const home = read('../public/index.html');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const check = process.argv.includes('--check');

function publish(file, html) {
  const path = '../public/' + file;
  if (check) assert.ok(read(path) === html, file + ' is stale. Run node guides/build.mjs');
  else writeFileSync(new URL(path, import.meta.url), html);
}

function homePart(pattern) {
  const match = home.match(pattern);
  assert.ok(match, 'Missing shared homepage component ' + pattern);
  return match[0];
}

// Use the same brand, store link and navigation on every page.
const header = homePart(/<header class="mast[^]*?<\/header>/)
  .replaceAll('href="#', 'href="/#').replace('href="./"', 'href="/"');
const install = homePart(/<a class="install"[^]*?<\/a>/);
const store = install.match(/href="([^"]+)"/)[1];
const app = {
  '@id': origin + '/#app',
  '@type': 'SoftwareApplication',
  name: 'Viterbi: Infinite Canvas Notes',
  alternateName: 'Viterbi',
  operatingSystem: 'Android',
  applicationCategory: 'ProductivityApplication',
  url: origin + '/',
  installUrl: store,
  sameAs: store,
};
const imageURL = file => origin + '/media/' + file;
const notes = 'features/pdf-dock-1600.webp';
const canvas = 'features/canvas-1600.webp';
const poster = 'editor-detail-poster.webp';
const homeImages = [notes, canvas, 'features/pdf-markup-1600.webp', 'features/pdf-connect-1600.webp', 'features/eyes-1600.webp', poster];
const pageImages = new Map([['', homeImages]]);

function guideImage(g) {
  if (g.art === 'library') return 'library.webp';
  if (g.art === 'loop') return poster;
  if (g.focus) return 'features/' + g.art + '-1600.webp';
  // The interactive exercises are inline illustrations, not screenshots.
  return null;
}

function imageMetadata(slug, title, file, alt) {
  const image = imageURL(file);
  const page = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: origin + '/' + slug,
    name: title,
    ...(pageImages.has(slug) && {
      primaryImageOfPage: {'@type': 'ImageObject', contentUrl: image, caption: alt},
    }),
    ...(slug ? {about: app} : {
      mainEntity: {...app, image, screenshot: homeImages.map(imageURL)},
    }),
  };
  return `<meta property="og:image" content="${image}">
  <meta property="og:image:alt" content="${escape(alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${escape(alt)}">
  <script type="application/ld+json">${JSON.stringify(page, null, 2).replaceAll('<', '\\u003c')}</script>`;
}
const footer = homePart(/<footer class="footer[^]*?<\/footer>/)
  .replace('href="#top"', 'href="/"');
const items = guides.map(g => `        <li><a href="/${g.slug}">${escape(g.label)} <span aria-hidden="true">→</span></a></li>`);
const directory = `    <section class="guide-index wrap" id="guides" aria-labelledby="guides-title">
      <div class="section-heading"><h2 id="guides-title">Viterbi guides</h2></div>
      <ul>
${items.join('\n')}
      </ul>
    </section>`;

function visual(g) {
  if (g.art === 'loop') {
    return `<figure class="guide-art">
          <video id="editor-loop" muted playsinline loop preload="none" width="1280" height="720"
            poster="/media/editor-detail-poster.webp" data-src="/media/editor-detail-zoom.mp4" aria-label="${escape(g.alt)}"></video>
          <button type="button" id="motion-toggle" class="motion-toggle" aria-controls="editor-loop" aria-label="Play animation" hidden><span aria-hidden="true"></span></button>
        </figure>`;
  }
  let example, action, reverse;
  if (g.art === 'plan' || g.art === 'fraction') {
    example = read(g.art + '.svg').trim().replace('<!-- description -->', escape(g.alt));
    [action, reverse] = g.art === 'plan' ? ['Show layout B', 'Show layout A'] : ['Edit the fraction', 'Reset the fraction'];
  } else {
    const library = g.art === 'library';
    const height = ['pdf-dock', 'library'].includes(g.art) ? 1000 : 800;
    const path = '/media/features/' + g.art;
    const src = '/media/' + guideImage(g);
    const srcset = library ? '' : `srcset="${path}-768.webp 768w, ${src} 1600w" sizes="(max-width: 800px) 92vw, (min-width: 1500px) 750px, 50vw"`;
    example = `<img src="${src}" ${srcset} width="1600" height="${height}" alt="${escape(g.alt)}"
              style="transform-origin: ${g.focus[0]}% ${g.focus[1]}%" fetchpriority="high">`;
    [action, reverse] = ['Zoom in', 'Full view'];
  }
  return `<figure class="guide-art">
          <div id="example">${example}</div>
          <button type="button" class="detail-button" aria-controls="example" data-reset="${reverse}" hidden>${action}</button>
        </figure>`;
}

function guidePage(g) {
  const canonical = origin + '/' + g.slug;
  const title = escape(g.title);
  const description = escape(g.description);
  const heading = escape(g.headline).replace(escape(g.accent), '<span>' + escape(g.accent) + '</span>');
  const picture = guideImage(g);
  if (picture) pageImages.set(g.slug, [picture]);
  const [preview, caption] = picture
    ? [picture, g.art === 'loop' ? 'A drawing of a ringed planet on Viterbi’s dark canvas.' : g.alt]
    : g.art === 'fraction' ? [notes, 'Handwritten equations beside a PDF in Viterbi.']
    : [canvas, 'A tablet showing a freehand mind map in Viterbi.'];
  const script = g.art === 'loop' ? 'showcase.js' : 'guides.js';
  const steps = g.steps.map(s => `          <li><h3>${escape(s.title)}</h3><p>${escape(s.body)}</p></li>`);
  const questions = g.faq.map(f => `          <details><summary>${escape(f.question)}</summary><p>${escape(f.answer)}</p></details>`);
  const source = g.source ? `
          <a class="guide-link" href="${escape(g.source.url)}">${escape(g.source.label)} <span aria-hidden="true">↗</span></a>` : '';
  return `<!doctype html>
<html lang="en-AU">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
  <meta name="theme-color" content="#0d192e">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  ${imageMetadata(g.slug, g.title, preview, caption)}
  <link rel="icon" href="/media/app-icon.webp" type="image/webp">
  <link rel="preload" href="/fonts/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/theme.css">
  <link rel="stylesheet" href="/notebook.css">
  <link rel="stylesheet" href="/guides.css">
  <script src="/${script}" defer></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  ${header}
  <main id="main">
    <section class="hero" aria-labelledby="guide-title">
      <div class="guide-intro wrap">
        <div class="guide-copy">
          <a class="guide-back" href="/#guides"><span aria-hidden="true">←</span> All guides</a>
          <h1 id="guide-title">${heading}</h1>
          <p>${escape(g.lead)}</p>
          ${install}
        </div>
        ${visual(g)}
      </div>
    </section>
    <section class="lesson wrap" aria-labelledby="exercise">
      <h2 id="exercise">${escape(g.exercise)}</h2>
      <ol>
${steps.join('\n')}
      </ol>
    </section>
    <section class="questions wrap" aria-labelledby="faq">
      <h2 id="faq">Common questions</h2>
      <div>
${questions.join('\n')}${source}
      </div>
    </section>
    <nav class="next-guides wrap" aria-label="Related guides">
      <a class="guide-link" href="/#guides"><span aria-hidden="true">←</span> All guides</a>
      <a class="guide-link" href="/${g.next.slug}">${escape(g.next.label)} <span aria-hidden="true">→</span></a>
    </nav>
  </main>
  ${footer}
</body>
</html>
`;
}

assert.equal(new Set(guides.map(g => g.slug)).size, guides.length, 'Duplicate guide path');
for (const [i, g] of guides.entries()) {
  assert.match(g.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(g.headline.includes(g.accent) && g.faq.length && g.steps.length);
  const next = guides[(i + 1) % guides.length];
  publish(g.slug + '.html', guidePage({...g, next}));
}
const block = /    <!-- Guide index -->[^]*?    <!-- End guide index -->/;
assert.match(home, block);
const imagesBlock = /  <!-- App images -->[^]*?  <!-- End app images -->/;
assert.match(home, imagesBlock);
const homeMeta = imageMetadata('', app.name, notes, 'Viterbi on Android with handwritten notes beside a PDF on gradient descent.');
publish('index.html', home
  .replace(block, '    <!-- Guide index -->\n' + directory + '\n    <!-- End guide index -->')
  .replace(imagesBlock, '  <!-- App images -->\n  ' + homeMeta + '\n  <!-- End app images -->'));
const paths = ['', ...guides.map(g => g.slug), 'ink-lab', 'privacy'];
function sitemapEntry(slug) {
  const images = (pageImages.get(slug) || []).map(file =>
    '    <image:image><image:loc>' + escape(imageURL(file)) + '</image:loc></image:image>');
  return ['  <url>', '    <loc>' + origin + '/' + slug + '</loc>', ...images, '  </url>'].join('\n');
}
// blog/build.mjs refreshes the blog entries on its own, using the same helper.
const entries = [...paths.map(sitemapEntry), ...sitemapEntries(loadPosts())];
publish('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>
`);
console.log(`${check ? 'Checked' : 'Built'} ${guides.length} guides and ${entries.length} sitemap entries.`);
