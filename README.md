# Metadata & Location Viewer

A installable web app for iOS Safari that reads a photo or file entirely on-device, shows its metadata (camera info, dimensions, dates, etc.), and — if the file has embedded GPS coordinates — plots the location on Google Maps.

No backend, no upload: everything runs client-side in the browser using the File API and the [`exifr`](https://github.com/MikeKovarik/exifr) EXIF/GPS parser (vendored locally in `js/vendor/exifr.js`, no CDN dependency).

## Features

- Choose a photo/file from the library, or take a new photo with the camera (`capture="environment"`)
- Parses EXIF/TIFF/GPS/IPTC/XMP tags (JPEG, PNG, HEIC/HEIF, TIFF, etc.)
- Shows camera make/model, lens, date taken, exposure, aperture, ISO, focal length, dimensions, and more
- If GPS coordinates are present: embeds a Google Maps view centered on the location, shows decimal + DMS coordinates and altitude, and links out to "Open in Google Maps"
- Falls back gracefully for files with no metadata or no GPS data
- "Show all raw tags" panel with the full parsed tag dump
- Installable as a home-screen app on iOS (manifest + apple-touch-icon + service worker app-shell caching)

## Running locally

Any static file server works:

```bash
python3 -m http.server 8000
# or
npx http-server -p 8000
```

Then open `http://localhost:8000/index.html`. On an iPhone, browse to the same URL in Safari, then use Share → **Add to Home Screen** to install it as an app.

## Deploying

This is a fully static site (`index.html`, `css/`, `js/`, `icons/`, `manifest.webmanifest`, `sw.js`) — it can be deployed as-is to GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any static host. HTTPS is required for the service worker and camera capture to work on iOS.

## Notes on Google Maps

The map is embedded via `https://www.google.com/maps?q=<lat>,<lng>&output=embed`, which does not require a Google Maps API key. If you'd rather use the official Maps Embed API (richer styling, POI data), swap the `iframe` `src` in `js/app.js` (`renderLocation`) for `https://www.google.com/maps/embed/v1/place?key=YOUR_API_KEY&q=<lat>,<lng>`.

## Privacy

Files are never uploaded anywhere — parsing happens fully in-browser via the File API. The only network request beyond the app's own static assets is the Google Maps iframe when a location is found.
