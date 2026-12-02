# heynicospanish.com

Marketing site for **HeyNico! Learning Spanish** (iPhone app, App Store id6836508787).
Static files served by GitHub Pages with the custom domain in `CNAME`.
Legal pages stay at https://heynico-spanish.web.app (terms, privacy, support, delete-account).

## Files
- `index.html`, `css/site.css`, `js/site.js`: the page. No build step, no dependencies.
- `a/n/`: Nico poses and village scenes (transparent WebP from the official kit, resized to 2x display size).
- `a/s/`: app screens (WebP) taken from the app demo recording (status bar cropped).
- `v/`: short muted app clips (H.264, x264 veryslow CRF 31-32) with WebP posters. Clips and posters load only near the viewport.
- `r/`: Rive canvas-lite runtime and `nico.riv` (hero wave). Only on screens 900px+ with a good connection, after the page loads; phones get a CSS two-pose wave.
- `f/nunito.woff2`: self-hosted Nunito variable (latin).
- `a/og.jpg`: 1200×630 share image.

## Motion
Hero intro, parallax village, Rive Nico with greetings in three accents, phrase marquee, accent switcher with
device-voice preview, count-up stats, sticky scroll story with app clips, auto-cycling app screens,
papel picado and confetti on the final call to action. `prefers-reduced-motion` shows everything still.
