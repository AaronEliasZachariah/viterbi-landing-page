// node reviews/build.mjs [--check] — generate the no-JS review lists in the homepage.
import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const {play, quotes, discord, email} = JSON.parse(read('feedback.json'));
const total = play.length + quotes.length + discord.length + email.length;
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fmt = new Intl.DateTimeFormat('en-AU', {year:'numeric', month:'short', day:'numeric', timeZone:'UTC'});

function starRating(rating) {
  assert.ok(Number.isInteger(rating) && rating >= 1 && rating <= 5);
  return `<span class="review-stars" role="img" aria-label="${rating} out of 5 stars">${'<i></i>'.repeat(rating)}${'<i class="empty"></i>'.repeat(5-rating)}</span>`;
}

function card(item, source) {
  const isPlay = source === 'Google Play';
  assert.ok(item.title && (item.body || item.summary));
  if (item.summary) assert.ok(!item.author && !item.body && !item.rating);
  const name = item.author ? escape(item.author) : item.tester ? 'Beta tester' : source === 'Email' ? 'Viterbi user' : 'Community member';
  const icon = source === 'Email' ? '<span class="mail-icon" aria-hidden="true"></span>' :
    `<img alt="" width="19" height="19" src="media/${isPlay ? 'google-play' : 'discord'}.svg">`;
  const date = item.date ? `<time datetime="${item.date}">${fmt.format(new Date(item.date))}</time>` : '';
  const byline = isPlay ? `<a href="https://play.google.com/store/apps/details?id=com.viterbi&amp;reviewId=${item.id}" aria-label="Read ${name} on Google Play">${name}</a>` : name;
  const info = isPlay ? starRating(item.rating) +
    (item.translated ? `<small>From ${escape(item.translated)}</small>` : '') :
    `<small>${item.subject ? 'Email subject' : source}${item.summary ? ' · Summary' : ''}</small>`;
  const text = item.summary ? `<p>${escape(item.summary)}</p>` : `<blockquote>${escape(item.body)}</blockquote>`;
  return `          <li class="review-card" data-source="${source}">
            <h3>${escape(item.title)}</h3>
            <div class="review-meta">${info}</div>
            ${text}
            <div class="review-author">${icon}<span>${byline}</span>${date}</div>
          </li>`;
}

// Start the reverse row just before the first item so the newest conversations enter from the left.
const community = [
  ...discord.map(item => ({item, source:'Discord'})),
  ...email.map(item => ({item, source:'Email'}))
].sort((a,b) => b.item.date.localeCompare(a.item.date));
const undated = quotes.map(item => ({item, source:'Discord'}));
const mixed = [];
for (const [index, entry] of community.entries()) {
  mixed.push(entry);
  if (index % 2 === 0 && undated.length) mixed.push(undated.shift());
}
mixed.push(...undated);
const first = mixed.slice(0, 4);
const incoming = mixed.slice(4).reverse();
const lowerRow = [...first, ...incoming];
// Keep the latest review first, with quick reactions spaced between longer accounts.
const short = play.filter(item => item.body.length < 50);
const longer = play.filter(item => item.body.length >= 50);
const playRow = [];
for (const [i, entry] of longer.entries()) {
  playRow.push(entry);
  if (i >= 3 && short.length) playRow.push(short.shift());
}
playRow.push(...short);
const summaryCounts = {'Google Play':play.length, Discord:discord.length+quotes.length, Email:email.length};
for (const item of email) assert.ok(item.body && !item.summary && !item.author && !item.body.includes('@'), 'Email excerpts must be anonymous quotes');
assert.equal(new Set(play.map(item=>item.id)).size, play.length);
for (const item of play) assert.match(item.id, /^[0-9a-f-]{36}$/);
assert.equal(new Set([...play,...quotes,...discord,...email].map(i=>i.body||i.summary)).size, total);

const html = `    <!-- Review carousel -->
    <section id="community" aria-label="Reviews and community feedback">
      <div class="review-rail" role="region" tabindex="0" aria-label="Google Play reviews">
        <ul class="review-set">
${playRow.map(item=>card(item,'Google Play')).join('\n')}
        </ul>
      </div>
      <div class="review-rail" role="region" tabindex="0" aria-label="Discord and email feedback" data-reverse>
        <ul class="review-set">
${lowerRow.map(({item,source})=>card(item,source)).join('\n')}
        </ul>
      </div>
      <div class="review-controls" hidden>
        <button id="review-motion" type="button">Pause</button>
        <button id="read-reviews" type="button" aria-haspopup="dialog">Read all ${total} <span aria-hidden="true">→</span></button>
      </div>
      <dialog id="review-dialog" aria-labelledby="review-title">
        <div class="reader-head">
          <h2 id="review-title">Reviews and feedback</h2>
          <button type="button" aria-label="Close reviews" autofocus>×</button>
        </div>
        <div class="reader-filters" role="group" aria-label="Filter by source">
          <button type="button" aria-pressed="true" data-filter="All">All ${total}</button>
${Object.entries(summaryCounts).map(([source,count])=>`          <button type="button" aria-pressed="false" data-filter="${source}">${source} ${count}</button>`).join('\n')}
        </div>
        <div class="reader-body">
          <p class="reader-note">Selected Google Play reviews, Discord feedback and anonymous email excerpts. Star ratings come from Google Play.</p>
          <ul class="reader-list"></ul>
        </div>
      </dialog>
    </section>
    <!-- End review carousel -->`;
const template = read('../public/index.html');
const section = /    <!-- Review carousel -->[^]*?    <!-- End review carousel -->/;
assert.match(template, section);
const built = template.replace(section, () => html);
if(process.argv.includes('--check')) assert.ok(template===built, 'Run node reviews/build.mjs to refresh the published reviews');
else writeFileSync(new URL('../public/index.html', import.meta.url), built);
console.log('Verified review counts', summaryCounts);
