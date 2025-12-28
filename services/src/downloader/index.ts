// src/downloader/index.ts

import express, { Request, Response } from 'express';
import { spawn } from 'child_process';

const app = express();
app.use(express.json());

// Metadata endpoint - get video info without downloading
app.post(
    '/metadata',
    (req: Request, res: Response): void => {
        const { url } = req.body as { url?: string };
        if (!url) {
            res.status(400).json({ error: 'Missing URL' });
            return;
        }

        const ytdlp = spawn('yt-dlp', [
            '--dump-json',
            '--no-download',
            url
        ]);

        let stdout = '';
        let stderr = '';

        ytdlp.stdout.on('data', (chunk: Buffer) => {
            stdout += chunk.toString();
        });

        ytdlp.stderr.on('data', (chunk: Buffer) => {
            stderr += chunk.toString();
            console.error('yt-dlp metadata ▶', chunk.toString());
        });

        ytdlp.on('error', (err: Error) => {
            console.error('yt-dlp spawn error:', err);
            res.status(500).json({ error: 'Failed to spawn yt-dlp', detail: err.message });
        });

        ytdlp.on('close', (code) => {
            if (code !== 0) {
                res.status(400).json({
                    error: 'Failed to fetch video metadata',
                    detail: stderr || 'Video may be private, unavailable, or geo-blocked'
                });
                return;
            }

            try {
                const info = JSON.parse(stdout);
                res.json({
                    title: info.title || 'Untitled',
                    duration: info.duration || 0,
                    uploader: info.uploader || info.channel || 'Unknown',
                    thumbnail: info.thumbnail || null,
                    description: info.description || null,
                });
            } catch (err) {
                res.status(500).json({ error: 'Failed to parse video metadata' });
            }
        });
    }
);

// Download endpoint - stream audio as MP3
app.post(
    '/download',
    (req: Request, res: Response): void => {
        const { url } = req.body as { url?: string };
        if (!url) {
            res.status(400).json({ error: 'Missing URL' });
            return;
        }

        let ytdlpStderr = '';
        let ffmpegStderr = '';
        let streamStarted = false;

        // 1) Spawn yt-dlp to fetch raw audio → stdout
        const ytdlp = spawn('yt-dlp', [
            '-f', 'bestaudio',
            '-o', '-',      // pipe download to stdout
            url
        ]);

        ytdlp.stderr.on('data', (chunk: Buffer) => {
            ytdlpStderr += chunk.toString();
            console.error('yt-dlp ▶', chunk.toString());
        });

        ytdlp.on('error', (err: Error) => {
            console.error('yt-dlp spawn error:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Failed to spawn yt-dlp', detail: err.message });
            }
        });

        // 2) Spawn ffmpeg to convert that raw audio → MP3 → stdout
        const ffmpeg = spawn('ffmpeg', [
            '-i', 'pipe:0',        // read from yt-dlp stdout
            '-vn',                 // drop any video tracks
            '-codec:a', 'libmp3lame',
            '-b:a', '192k',        // target ~192kbps
            '-f', 'mp3',           // format MP3
            'pipe:1'               // write to stdout
        ]);

        ffmpeg.stderr.on('data', (chunk: Buffer) => {
            ffmpegStderr += chunk.toString();
            console.error('ffmpeg ▶', chunk.toString());
        });

        ffmpeg.on('error', (err: Error) => {
            console.error('ffmpeg spawn error:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Failed to spawn ffmpeg', detail: err.message });
            }
        });

        // Track when we start sending data
        ffmpeg.stdout.once('data', () => {
            streamStarted = true;
            res.setHeader('Content-Type', 'audio/mpeg');
        });

        // Handle yt-dlp exit
        ytdlp.on('close', (code) => {
            if (code !== 0 && !streamStarted && !res.headersSent) {
                res.status(400).json({
                    error: 'Download failed',
                    detail: ytdlpStderr || 'Video may be private, unavailable, or geo-blocked'
                });
                ffmpeg.kill();
            }
        });

        // Handle ffmpeg exit
        ffmpeg.on('close', (code) => {
            if (code !== 0 && !streamStarted && !res.headersSent) {
                res.status(500).json({
                    error: 'Audio conversion failed',
                    detail: ffmpegStderr || 'ffmpeg encountered an error'
                });
            }
        });

        // Wire the streams: yt-dlp → ffmpeg → HTTP response
        ytdlp.stdout.pipe(ffmpeg.stdin!);
        ffmpeg.stdout.pipe(res);
    }
);

const PORT = parseInt(process.env.PORT ?? '3001', 10);
app.listen(PORT, () => {
  console.log(`Downloader listening on http://localhost:${PORT}`);
});
