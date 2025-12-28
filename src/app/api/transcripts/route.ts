export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { auth } from '../../../auth'

import OpenAI from 'openai';
import { toFile } from 'openai/uploads';
import prisma from '../../../lib/prisma';

const DOWNLOADER_URL = process.env.DOWNLOADER_URL || 'http://localhost:3001';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});
  

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const items = await prisma.transcript.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(items)
}

export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }
        const { url } = await req.json();

        if (!url) {
            return NextResponse.json({ error: 'Missing url' }, { status: 400 });
        }

        console.log('Received URL:', url);

        // 1) Fetch video metadata to get real title
        const metaRes = await fetch(`${DOWNLOADER_URL}/metadata`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
        });

        let title = 'Untitled';
        if (metaRes.ok) {
            const metadata = await metaRes.json();
            title = metadata.title || 'Untitled';
            console.log('Video metadata:', metadata);
        } else {
            const metaError = await metaRes.json().catch(() => ({}));
            console.warn('Failed to fetch metadata:', metaError);
            // Continue anyway - we'll use 'Untitled' as fallback
        }

        // 2) Download and convert audio
        const audioRes = await fetch(`${DOWNLOADER_URL}/download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
        });

        if (!audioRes.ok) {
            const errorBody = await audioRes.json().catch(() => ({ error: 'Download failed' }));
            return NextResponse.json(
                { error: errorBody.error || 'Downloader failed', detail: errorBody.detail },
                { status: 502 }
            );
        }

        // 3) Stream audio to OpenAI Whisper
        const file = await toFile(
            audioRes.body as any,
            'audio.mp3'
        );

        const resp = await openai.audio.transcriptions.create({
            file: file,
            model: 'whisper-1'
        });

        const text = resp.text;
        console.log('Transcription complete, length:', text.length);

        // 4) Save to database
        const created = await prisma.transcript.create({
            data: {
                title,
                text,
                userId: session.user.id
            },
        })

        return NextResponse.json(created, { status: 201 });
    }
    catch (err: any) {
        console.error('Transcription error:', err);
        return NextResponse.json(
            { error: err.message || 'Unknown error' },
            { status: 500 }
        );
    }
}  