# heynicospanish.com

Marketing site for **HeyNico! Learning Spanish** (iPhone app, App Store id6836508787).
Static files served by GitHub Pages with the custom domain in `CNAME`.
Legal pages stay at https://heynico-spanish.web.app (terms, privacy, support, delete-account).

## Files
- `index.html`, `css/site.css`, `js/site.js`: the page. No build step, no dependencies.
- `a/n/`: Nico posters for lessons and the hero, plus village scenes.
- `a/cast/` contains the individual 30 fps transparent AVIF gestures, WebP fallbacks, matching stills and travel card backgrounds. The data-gesture value selects the clip in `js/nico.js`. The learning pages use CSS under prefers-reduced-motion: no-preference.
- `a/s/`: app screens (WebP) taken from the app demo recording (status bar cropped).
- `v/`: short muted app clips (H.264, x264 veryslow CRF 31-32) with WebP posters. Clips and posters load only near the viewport.
- `js/nico.js` renders the transparent hero wave from `v/nico-hola-hd.mp4` (color and mask side by side). Reduced motion and data saver use the WebP poster.
- `f/nunito.woff2`: self-hosted Nunito variable (latin).
- `a/og.jpg`: 1200×630 share image.

## Motion
Hero intro, parallax village, Animated Nico with greetings in three accents, phrase marquee, accent switcher with
device-voice preview, count-up stats, sticky scroll story with app clips, auto-cycling app screens,
papel picado and confetti on the final call to action. `prefers-reduced-motion` shows everything still.
