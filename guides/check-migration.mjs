// node guides/check-migration.mjs [--live]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import handler from '../verification.mjs';

const live = process.argv.includes('--live');
const origin = 'https://viterbi-ink.app';
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const paths = [...sitemap.matchAll(/<(?:image:)?loc>([^<]+)</g)].map(([, href]) => {
  const url = new URL(href);
  assert.equal(url.origin, origin);
  return url.pathname;
});
const routes = new Set([...paths, '/robots.txt', '/sitemap.xml', '/reviews.js', '/pdf-annotation?utm_source=chatgpt.com&via=a%2Fb']);
const env = {ASSETS: {fetch: () => new Response('static')}};
for (const host of ['viterbi.aeliasz.com', 'viterbi.eliascorp.org', 'www.viterbi-ink.app']) {
  for (const path of routes) {
    const src = 'https://' + host + path;
    let response = live ? await fetch(src, {redirect:'manual',signal:AbortSignal.timeout(12000)}) : await handler.fetch(new Request(src), env);
    assert.equal(response.status, 301, src);
    let target = new URL(response.headers.get('Location'), src).href;
    if (host === 'viterbi.eliascorp.org' && target === 'https://viterbi.aeliasz.com' + path) {
      response = await fetch(target, {redirect:'manual',signal:AbortSignal.timeout(12000)});
      assert.equal(response.status, 301);
      target = new URL(response.headers.get('Location'), target).href;
    }
    assert.equal(target, origin + path, src);
  }
  console.log(host, routes.size, 'redirects passed');
}
for (const host of ['viterbi.aeliasz.com', 'viterbi-ink.app']) {
  const file = 'googlec016399bb48bd707.html';
  const url = 'https://' + host + '/' + file;
  const r = live ? await fetch(url, {redirect:'manual'}) : await handler.fetch(new Request(url), env);
  assert.equal(await r.text(), 'google-site-verification: ' + file);
}
console.log('Ownership checks passed');
