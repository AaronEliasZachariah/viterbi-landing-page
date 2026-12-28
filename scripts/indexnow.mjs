// node scripts/indexnow.mjs [--dry-run] [url...]
// Tells Bing and the other IndexNow search engines which pages are new or changed. Run it once the
// deploy is live. With no URLs it sends every page in public/sitemap.xml. --dry-run only prints the request.
import { readFileSync } from 'node:fs';

const host = 'viterbi-ink.app';
const key = '7c3f9e2a8b1d4f6e9a0c5b2d8e4f1a37';
const keyLocation = `https://${host}/${key}.txt`;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const unknown = args.find(arg => arg.startsWith('-') && arg !== '--dry-run');
if (unknown) throw new Error('Unknown option ' + unknown);

const chosen = args.filter(arg => arg !== '--dry-run');
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const pages = chosen.length ? chosen : [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
// Accept /blog/my-post as well as the full address.
const urlList = [...new Set(pages.map(page => new URL(page, `https://${host}/`).href))];
const outside = urlList.find(url => !url.startsWith(`https://${host}/`));
if (outside) throw new Error(`IndexNow only accepts pages on ${host}: ${outside}`);

const body = JSON.stringify({host, key, keyLocation, urlList}, null, 2);
if (dryRun) console.log(body);
else {
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: {'Content-Type': 'application/json; charset=utf-8'},
    body,
    signal: AbortSignal.timeout(20000),
  });
  // 200 means accepted. 202 means accepted while the key file is still being checked.
  if (response.ok) console.log(`IndexNow accepted ${urlList.length} URLs (HTTP ${response.status}).`);
  else {
    console.error(`IndexNow refused the request (HTTP ${response.status}). ${await response.text()}`);
    if (response.status === 403) console.error(`Check that ${keyLocation} is live and contains only the key.`);
    process.exitCode = 1;
  }
}
