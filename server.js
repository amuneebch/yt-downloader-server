const express = require("express");
const { spawn } = require("child_process");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

// Turns a video title into a safe ASCII filename (for the plain filename= part of the header)
function sanitizeFilename(name) {
  const ascii = name.replace(/[^\x20-\x7E]/g, "").replace(/[\\/:*?"<>|]/g, "").trim();
  return (ascii || "video").slice(0, 150);
}

app.get("/api/download", (req, res) => {
  const videoUrl = req.query.url;

  if (!videoUrl) {
    return res.status(400).json({ error: "Paste a YouTube link first." });
  }

  // Step 1: ask yt-dlp for the video's title (so we can name the downloaded file)
  const titleProc = spawn("yt-dlp", ["--print", "%(title)s", "--no-warnings", videoUrl]);
  let title = "";
  let titleErrOutput = "";

  titleProc.stdout.on("data", (d) => (title += d.toString()));
  titleProc.stderr.on("data", (d) => (titleErrOutput += d.toString()));

  titleProc.on("error", (err) => {
    // This fires if yt-dlp isn't installed / not on PATH
    return res.status(500).json({
      error: "yt-dlp isn't installed or isn't on your system PATH.",
      detail: err.message,
    });
  });

  titleProc.on("close", (code) => {
    if (res.headersSent) return; // already responded (e.g. from the error handler above)

    if (code !== 0 || !title.trim()) {
      return res.status(400).json({
        error: "Couldn't fetch that video. It may be private, age-restricted, or an invalid link.",
        detail: titleErrOutput.trim().slice(0, 400),
      });
    }

    const rawTitle = title.trim();
    const safeTitle = sanitizeFilename(rawTitle);

    res.header(
      "Content-Disposition",
      `attachment; filename="${safeTitle}.mp4"; filename*=UTF-8''${encodeURIComponent(rawTitle)}.mp4`
    );
    res.header("Content-Type", "video/mp4");

    // Step 2: actually stream the video through yt-dlp straight to the response
    // -f "best[ext=mp4]/best" picks a single pre-merged file so no ffmpeg is required
    const dl = spawn("yt-dlp", [
      "-f", "best[ext=mp4]/best",
      "-o", "-",
      "--no-warnings",
      "--no-part",
      videoUrl,
    ]);

    let dlErrOutput = "";
    dl.stderr.on("data", (d) => {
      const text = d.toString();
      dlErrOutput += text;
      process.stdout.write(text); // show yt-dlp's live progress in the terminal
    });

    dl.on("error", (err) => {
      if (!res.headersSent) {
        res.status(500).json({ error: "Couldn't start the download.", detail: err.message });
      }
    });

    dl.stdout.pipe(res);

    dl.on("close", (code) => {
      if (code !== 0 && !res.writableEnded) {
        console.error("yt-dlp error:", dlErrOutput.trim());
      }
    });
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});