---
title: 'Why true infinite zoom is so hard on Android (and why I spent eight months on it)'
seo_title: 'True infinite zoom on Android: why it is hard and what it feels like'
description: 'What true infinite zoom actually means for your notes, why most canvases stop somewhere, and the story of building Viterbi Ink as a solo developer.'
target_query: infinite zoom app android
date: 2026-12-28
updated: 2026-12-28
image: /media/features/zoom-1600.webp
image_alt: "Zooming deep into a handwritten note on Viterbi Ink's infinite canvas."
related:
  - /infinite-zoom
  - /endless-paper-android-alternative
faq:
  - q: What is true infinite zoom?
    a: It means you can keep zooming into any part of your canvas and keep writing at a comfortable size, with no point where the app stops you or your ink starts to break up.
  - q: Is there an Endless Paper app for Android?
    a: Not that I know of. Endless Paper is an iPad app. I built Viterbi Ink because I wanted that kind of zoom on Android.
  - q: Is Viterbi Ink free?
    a: Yes. It's free, has no ads and will stay ad-free. It's in early access on Google Play.
---

A while ago I saw someone on an iPad zoom into a single word of their notes, then into a letter of that word, and start a whole new mindmap inside it. That was Endless Paper. I went looking for the same thing on Android and couldn't find it, so I built Viterbi Ink. This post is about why that took me about eight months, and what "true infinite zoom" actually gets you when you study.

If you want the comparison of Android infinite canvas apps, that's in my [last post](/blog/infinite-canvas-apps-android). This one goes deeper on zoom itself.

## What true infinite zoom feels like

Most people think of zoom as a way to look closer. With true infinite zoom it becomes a way to organise.

Say you're studying cardiology. At the top level you write "Heart" and draw a few branches: anatomy, conduction, heart failure, arrhythmias. You zoom into "arrhythmias" and there's room for a full page on atrial fibrillation. You zoom into one line of that page and write out the mechanism. Zoom into one word of the mechanism and add the drug that targets it.

Zoom all the way back out and it's still just "Heart" with four branches. Everything else is tucked inside, in the place where it belongs.

It works with PDFs too. Drag a clip out of your lecture slides, zoom into it, and write your own notes inside the clip, right next to the bit of the slide they explain.

And at the end of a term, you can zoom out until every week's notes fit on one screen. Twelve weeks of lectures become one map you can actually see.

That's the whole idea. Detail lives inside the thing it explains, instead of on page 14 of a notebook.

## Why most canvases stop somewhere

If you've tried a few canvas apps, you've probably hit one of these:

- **A hard zoom limit.** You pinch and nothing happens. Often around a few thousand percent.
- **Ink that gets wobbly.** Lines that were smooth turn jagged or shaky once you're deep enough.
- **Strokes that land in the wrong spot.** The ink appears slightly away from your pen tip.
- **Slowdowns on big canvases.** Panning gets choppy once you've filled a lot of space.

None of this is because other developers did a bad job. A zoom limit is a sensible design choice. Phones and tablets have limits on how precisely they can describe a position and how much they can draw each frame, and for most drawing and note apps a fixed range is plenty. Capping it keeps everything fast and reliable.

The trouble is that "plenty" stops being plenty the moment you use zoom to nest ideas inside each other. Each level of nesting multiplies how far in you are. A few levels of a mindmap and you're far past where most apps were designed to go.

## Why Android makes it harder

Android runs on thousands of different devices. A flagship Galaxy Tab and a three-year-old budget phone both have to feel smooth, with very different amounts of power and memory. Pen input also has to feel instant. If ink lags behind the S Pen even a little, it feels wrong straight away.

So the real challenge isn't just "zoom forever". It's zoom forever, keep the ink exactly under the pen at every level, stay smooth while you pan across a huge canvas, and do it on a mid-range tablet without draining the battery. Getting each one alone isn't too bad. Getting all of them at once is where most of my eight months went.

## The trade-offs I chose

Without getting into how it works under the hood, these were the decisions that shaped the app:

- **Depth over decoration.** I spent my time on zoom, ink and speed before adding lots of brush types or templates. Those can come later. Zoom couldn't be bolted on later.
- **Your pen size shouldn't depend on where you are.** When you zoom into a tiny corner of a mindmap, the pen writes at a normal size for that level. You never have to keep changing the stroke width as you go deeper. I call this adaptive thickness.
- **Ink should feel the same at every level.** The pen should respond the same way whether you're at the top of your map or ten levels deep. If writing feels different down there, you stop trusting it.
- **Zooming out has to stay readable.** If you write a whole page inside one word, zooming back out shouldn't turn into a grey smudge. The overview should still look like your overview.
- **Everything stays on your device.** Canvases work offline and stay on your tablet or phone.

## Who it's for

I'm a final-year engineering student, and the subjects where this helps most are the content-heavy ones: medicine, law, the sciences, engineering. Places where there are layers of detail under every idea. It's built for engineers like me too, because design notes and derivations have the same layered shape.

A few ways I use it:

- **Top-down mindmaps.** I keep the big picture visible and zoom in only when I need the detail. It's easier to see how ideas connect when the detail isn't crowding the page.
- **PDFs on the canvas.** I drop lecture slides or a paper onto the canvas, drag clips out of it and place them where they fit in my map. Each clip links back to its exact spot in the PDF, so I can jump back when I need the context.
- **Going back over things.** Zooming out to the top level and trying to remember what's inside each branch before zooming in is a surprisingly good way to test yourself.

## Try the zoom test yourself

You don't have to take my word for any of this. Open any canvas app, write a short word, zoom into one letter as far as you can and write another word there. Repeat a few times, then check whether the app let you keep going and whether the ink still looks clean. My last post has a fuller version of [the two-minute test](/blog/infinite-canvas-apps-android).

## Where Viterbi Ink is now

Viterbi Ink is free, in early access, has no ads and will stay ad-free. It's built for the S Pen and Samsung Galaxy tablets, with document support like Samsung Notes, and it works on Android phones too.

I believe it's the only Android app with true infinite zoom at the moment, but if you know another, tell me and I'll add it to the comparison. I'm one person building this, so feedback really does shape what comes next. You can reach me at contact@viterbi-ink.app.

[Get Viterbi Ink on Google Play](https://play.google.com/store/apps/details?id=com.viterbi&referrer=utm_source%3Dblog%26utm_medium%3Dseo%26utm_campaign%3Dtrue-infinite-zoom)
