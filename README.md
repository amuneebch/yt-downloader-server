# YouTube Downloader

Paste a link, click Download, get the video file.

## Why you need to run a server (not just open the HTML file)

Browsers can't talk to YouTube directly and save a file to disk — that's blocked
for security reasons. So this app has two parts:

- `public/index.html` — the page you interact with
- `server.js` — a small local server that fetches the video and streams it to your browser

You need Node.js installed to run the server piece.

## Setup

1. **Install Node.js** (v18 or newer) from https://nodejs.org if you don't have it.
2. Open a terminal in this folder and install dependencies:
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open your browser to:
   ```
   http://localhost:3000
   ```
5. Paste a YouTube URL, click **Download**. The video saves to your normal Downloads folder.

## Notes

- Downloads the highest-quality format that has both video and audio combined.
- Age-restricted, private, or region-locked videos may fail to fetch — that's a
  YouTube-side restriction, not a bug in this app.
- This tool is for downloading your own content or content you have the right to
  download (e.g. Creative Commons videos). Respect copyright and YouTube's Terms
  of Service when using it.
- If `npm install` fails or YouTube changes something and downloads stop working,
  update the dependency: `npm install @distube/ytdl-core@latest`.
