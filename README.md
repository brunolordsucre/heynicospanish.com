# heynicospanish.com

Marketing site for **HeyNico! Learning Spanish** (iPhone app, App Store id6836508787).
Static files served by GitHub Pages with the custom domain in `CNAME`.
Legal pages stay at https://heynico-spanish.web.app (terms, privacy, support, delete-account).

## Files
- `index.html`, `css/site.css`, `js/site.js`: the page. No build step, no dependencies.
- `a/n/`: Nico poses and village scenes (transparent WebP from the official kit).
- `a/s/`: app screens taken from the app demo recording (status bar cropped).
- `v/`: short muted app clips (H.264) with poster frames. They load only when visible.
- `r/`: Rive runtime and `nico.riv` (hero wave). Loaded after the page, skipped with reduced motion or data saver.
- `a/og.jpg`: 1200×630 share image.

## Motion
Hero intro, parallax village, Rive Nico with greetings in three accents, phrase marquee, accent switcher with
device-voice preview, count-up stats, sticky scroll story with app clips, auto-cycling app screens,
papel picado and confetti on the final call to action. `prefers-reduced-motion` shows everything still.
