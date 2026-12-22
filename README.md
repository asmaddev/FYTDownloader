# FYTDownloader by Asmadhouss

Desktop downloader for YouTube, TikTok, Instagram and Facebook.
Built with Electron + React + Tailwind, using yt-dlp and ffmpeg.

## Setup (Windows)

1. Install Node.js LTS from https://nodejs.org
2. Download `yt-dlp.exe` from https://github.com/yt-dlp/yt-dlp/releases and place it in `resources/bin/`
   (or set its path in Settings, or add it to PATH).
3. Install ffmpeg (for HD merging and MP3 conversion):
   `winget install Gyan.FFmpeg`, then set the folder in Settings if it is not detected.
4. In the project folder:

   ```
   npm install
   npm run dev       # development mode with hot reload
   npm start         # build and run once
   npm run dist      # build a Windows installer in /release
   ```

## Notes

- Private Instagram or Facebook content: sign in to the site in Chrome/Edge/Firefox, then choose that
  browser under Settings → Sign-in for private content.
- Pause keeps partial files; Resume continues from where it stopped.
- The archive file (`archive.txt`) in the app data folder prevents downloading the same video twice.
- If a site changes and downloads fail, click "Check tools" and update yt-dlp (`yt-dlp -U`).
