---
title: 'Infinite canvas note apps on Android in 2027: what "true infinite zoom" means and which apps have it'
seo_title: 'Infinite canvas note apps on Android (2027): true infinite zoom explained'
description: 'Which Android note apps have an infinite canvas, what "true infinite zoom" means, and a two-minute test that shows how deep any app goes.'
target_query: infinite canvas app android
date: 2026-12-28
updated: 2026-12-28
image: /media/features/canvas-1600.webp
image_alt: "A handwritten mindmap of deep learning topics on Viterbi Ink's infinite canvas, with a stylus beside the tablet."
related:
  - /infinite-canvas-android
  - /infinite-zoom
  - /endless-paper-android-alternative
faq:
  - q: Is there an Endless Paper app for Android?
    a: Not that I know of. Endless Paper is an iPad app. I built Viterbi Ink because I wanted that kind of infinite zoom on Android, and it works on Android phones and tablets.
  - q: Is Viterbi Ink free?
    a: Yes. It's free, it has no ads and it will stay ad-free. It's in early access on Google Play.
  - q: Does Viterbi Ink work on phones?
    a: Yes. It's optimised for the S Pen and Samsung Galaxy tablets, and it works on Android phones too.
  - q: Does Viterbi Ink work offline?
    a: Yes. It works offline, and your canvases stay on your device.
  - q: Can I put PDFs on the canvas?
    a: Yes. You can put PDFs on the canvas and drag clips out of them, and each clip links back to its exact spot in the PDF. You can also keep a document open side by side with the canvas.
---

If you want an infinite canvas app on Android, Concepts, Infinite Design, Lorien, Butterfly and Viterbi Ink all give you a page you can pan in any direction. If you also want to keep zooming in without hitting a limit, I believe Viterbi Ink is the only Android app with true infinite zoom at the moment (unless I'm mistaken, tell me if you know another).

I should say up front that I make Viterbi Ink. I'm a final-year engineering student, and I built it over about eight months because I wanted something like Endless Paper on iOS and couldn't find it on Android. So read the comparison with that in mind. I've stuck to facts you can check, and the test near the end works on any app, including mine.

## Infinite canvas and infinite zoom are different things

An **infinite canvas** means you can pan forever. There's no edge of the page, so you start somewhere in the middle and write outwards.

**True infinite zoom** is about depth. You can zoom into the full stop at the end of a sentence, write a paragraph inside it, zoom into one letter of that paragraph and keep going. Three things have to hold before I'd call it that:

- You never reach a maximum zoom level.
- New ink lands exactly where your pen is, however deep you are.
- Strokes stay crisp at every level, and they're still in the right place when you zoom back out.

Vector ink gets you part of the way. A vector app stores each stroke as a path and redraws it at whatever size you're looking at, so the edges stay clean. How far down you can go is a separate limit, and it's worth testing for.

![A coral flower drawn inside a round greenhouse window in Viterbi Ink, with a stylus touching one petal and a zoom readout of 2630×.](/media/features/zoom-1600.webp "One small part of a larger drawing in Viterbi Ink. The readout at the top right says 2630×.")

Plenty of people only need the infinite canvas. If your notes sit on one level, like a flowchart, it does the job on its own. If you want to see what infinite zoom feels like, try [drawing a galaxy inside a letter](/infinite-zoom).

## Why zoom runs out in most apps

The usual reason is number precision, and it's simpler than it sounds.

An app stores every point of every stroke as numbers: how far across, how far down. Each number gets a fixed amount of room. One common format keeps about seven digits, and a bigger one keeps about sixteen.

Say you have seven digits, and a point sits 1,234.567 units across the canvas. All seven are used up. Now zoom in until your whole screen fits between 1,234.567 and 1,234.568. There's no digit left to describe anything in between, so every point you draw gets rounded to one side or the other. On screen, that looks like handwriting with steps in it, lines that shake when you pan, or ink that lands a little away from the pen.

The bigger format pushes the problem deeper, but it's still there. So most apps pick a sensible maximum zoom and stop you before the ink starts to misbehave. That's a fair choice, because most drawings never go that deep. Going past it means keeping track of position in a different way, which is a post of its own.

## What to look for in an infinite canvas app

- **Vector ink.** Handwriting stays sharp when you zoom in, and you can usually move or recolour a stroke later.
- **Zoom depth.** Think about whether you need it. A flowchart doesn't. A whole semester on one canvas does.
- **Stroke thickness when you zoom.** If the pen is a fixed size on the canvas, a fine line turns into a thick marker once you've zoomed in. Check whether the app can adapt it for you.
- **PDFs and documents.** If you study from slides and papers, check that you can keep them next to your notes and find the original page again later.
- **Offline.** Put your tablet in aeroplane mode and try it before you need it in a lecture theatre with bad wifi.
- **Price.** Some apps are free, some are a one-off purchase and some are a subscription. Check what the free version includes.

## Infinite canvas apps on Android compared

These details come from each app's own site, manual or store listing, checked in December 2026. Where I couldn't confirm something, I've written "see their site".

| App | Runs on | Canvas and zoom | Good for | Price |
|---|---|---|---|---|
| [Concepts](https://concepts.app/) | Android, iPad, iPhone, Windows | Infinite canvas with editable vector strokes. The manual says "lines stay sharp no matter how far you go" | Sketching, design and diagrams | Free tier. Essentials is US$39.99 once, or you can subscribe for US$4.99 a month or US$29.99 a year |
| [Infinite Design](https://play.google.com/store/apps/details?id=com.brakefield.idfree) | Android | Infinite canvas you can pan, zoom or rotate, with vector path editing | Vector illustration | See their Google Play listing |
| [Lorien](https://f-droid.org/packages/studio.germaz.lorien/) | Android, from F-Droid | Infinite canvas with pinch-to-zoom. Vector strokes with "crisp visuals at any zoom level" | Open-source drawing and notes that work offline | Free, open source (GPLv3) |
| [Butterfly](https://butterfly.linwood.dev/) | Android, Windows, macOS, Linux, web | Infinite canvas. See their site for zoom | Open-source notes across different devices | Free, open source |
| Viterbi Ink | Android phones and tablets | True infinite canvas and true infinite zoom. Stroke thickness adapts as you zoom | Handwritten notes and mindmaps beside PDFs, especially with an S Pen on a Galaxy Tab. Works offline | Free, no ads, early access |

The pages I've linked for the other four don't list a maximum zoom, so I can't tell you where each one stops, or whether it does. That's what the test below is for.

If you sketch or design, start with Concepts. For vector illustration, start with Infinite Design. If open source matters to you, try Lorien and Butterfly. If you take handwritten notes on a Galaxy Tab and want to keep going deeper, that's what I made Viterbi Ink for. You can [get Viterbi Ink on Google Play](https://play.google.com/store/apps/details?id=com.viterbi&referrer=utm_source%3Dblog%26utm_medium%3Dseo%26utm_campaign%3Dinfinite-canvas-apps-android).

If you're coming from an iPad, you might be looking for Endless Paper or Ahmni. Both are great infinite canvas apps, and neither is on Android. Endless Paper is the reason I started building mine, so I wrote [a short guide for people coming from it](/endless-paper-android-alternative).

## How I use it for dense subjects

Medicine, law, the sciences and engineering share a problem. There are hundreds of small details, and they only make sense once you see how they connect. Splitting them across pages hides the connections.

So I keep a whole subject on one canvas, as one mindmap. The screenshot near the top of this post covers a deep learning unit. Zoomed out, you see the big headings, like loss functions, feature extraction and back propagation. Zoom into one and the detail is sitting there: the formula, a quick sketch, the slide it came from.

The same shape works for other subjects:

- **Pharmacology:** drug classes on the top level, the mechanism inside each class, then side effects and interactions inside each drug.
- **Contract law:** the elements of a contract on the top level, the leading cases inside each element, then the facts inside each case.

Two things make this easier. The pen adapts as I zoom, so I'm not changing its size every time I drop into a branch. I also drag clips out of the PDF instead of copying diagrams by hand. Each clip links back to the exact spot it came from, so I can jump back when I've forgotten the context.

![Handwritten headings about gait variability and neurodegenerative disease on a Viterbi Ink canvas, with arrows leading to clips from two research papers.](/media/features/pdf-connect-1600.webp "Clips from two papers on gait and dementia, with notes around them.")

## Test any app's zoom depth in two minutes

1. Open a blank canvas and write a short word with a dot in it, like "ink".
2. Zoom in until the dot on the i fills most of the screen. Write another short word inside it.
3. Do the same with the dot in the new word. Aim for ten rounds, or stop when the app does.
4. At the deepest point, draw a slow diagonal line and a small circle, then pan around a little.
5. Zoom all the way back out, then go back down to the last word you wrote.

The depth adds up fast. If the dot starts at a fiftieth of the height of your screen, each round takes you 50 times deeper, and five rounds is already past 300 million times.

Now check four things:

- **Did the zoom stop?** That's the app's limit, and it may be far more than you'll ever need.
- **Are the line and circle smooth?** Steps, shaking or ink that lands away from the pen tip mean the app has run out of precision.
- **Did you have to change the pen size?** Count how many times.
- **Was everything there on the way back?** Every word should be crisp and where you left it.

Then try it again a long way from where you started, because precision usually gets worse the further out you go.

If you find another Android app that gets through all ten rounds, please [email me](mailto:contact@viterbi-ink.app). I'd like to try it, and I'll add it to this page.
