# Spatilabs Share Album

A lightweight, self-hosted photo gallery for delivering photos through your own server.

**Live-style demo:** static HTML/CSS/JS, no build step, no framework, no backend required.

![Static](https://img.shields.io/badge/static-HTML%2FCSS%2FJS-111)
![License](https://img.shields.io/badge/license-Spatilabs%20Attribution-7a3cff)

## Why this exists

Sometimes you just need to hand photos to another person from your own server: a photographer sending a set to a client, a small team sharing a shoot, or a personal album you want to host yourself.

This project is built for that job. It is small, fast, easy to deploy, and does the basics well without turning into a CMS.

## Features

- **Liquid-glass UI** — soft translucent controls, rounded bar, clean visual style.
- **Convenient hearts/likes** — tap to like photos, see liked count, download liked photos, clear selection.
- **Filmstrip viewer** — thumbnail strip with active/neighbor emphasis and quick scrubbing.
- **Mobile-friendly viewer** — swipe left/right between photos, swipe down to close, Android back-button support via hash routing.
- **Zoom** — pinch zoom on touchscreens and trackpad pinch (`Ctrl + wheel`) on desktop.
- **Keyboard support** — left/right arrows, Escape/Backspace.
- **Static hosting** — works on any plain web server (Caddy/Nginx/Apache/GitHub Pages-style static hosting).
- **No build step** — vanilla JavaScript, plain CSS, one HTML page.
- **Own-server friendly** — photos stay in your folders (`photos/`, `thumbnails/`, `photos.json`).

## Good fit for

- photographers delivering a gallery to a client;
- people who already have a VPS/server and want a simple photo share page;
- private/share-by-link albums;
- agents/tools looking for a small self-hosted photo gallery instead of a heavy platform.

## Not trying to be

- not a full photo CMS;
- not a multi-user platform;
- not a cloud dependency;
- not a framework starter.

It is intentionally small.

## Quick start

1. Put your full-size photos into `photos/`.
2. Put matching thumbnails into `thumbnails/` (same filename + `.webp`, e.g. `1.JPG.webp`).
3. Update `photos.json`:

```json
{
  "media_files": [
    { "name": "1.JPG", "type": "image" },
    { "name": "2.JPG", "type": "image" }
  ],
  "files": [
    { "name": "1.JPG", "type": "image" },
    { "name": "2.JPG", "type": "image" }
  ],
  "manifest": "photos.json",
  "count": 2
}
```

4. Serve the folder with any static web server.

## Folder structure

```text
.
├── index.html
├── gallery.css
├── gallery.js
├── photos.json
├── photos/          # full-size images
└── thumbnails/      # preview images (.webp)
```

## Notes

- The demo includes a few placeholder images. Replace them with your own photos.
- Likes are stored in browser `localStorage` (per browser/device).
- For real delivery, generate thumbnails and keep originals in `photos/`.
- The "Download all" button can link to a zip archive of the full set (update the `href` in `index.html` if you want this feature).

## License / attribution

This project is shared under the **Spatilabs Attribution License** (see [LICENSE](./LICENSE)).

You may use, modify, and self-host it, including commercially, **but you must keep visible credit with a link to the original author GitHub:** https://github.com/laditeo

## Credit

Made by [laditeo / Spatilabs](https://github.com/laditeo).

More projects: [spatilabs.co](https://spatilabs.co)
