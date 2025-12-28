export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { auth } from '@/auth'
import prisma from '@/lib/prisma';


export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
    const session = await auth()
    const { id } = await ctx.params

    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const item = await prisma.transcript.findFirst({
        where: { id: id, userId: session.user.id },
    })
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    return NextResponse.json({ ...item, createdAt: item.createdAt.toISOString() })
}

// export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
//     const session = await auth()
//     if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

//     const data = await req.json().catch(() => ({}))
//     // Only allow fields you support:
//     const update: Partial<{ title: string; text: string }> = {}
//     if (typeof data.title === 'string') update.title = data.title
//     if (typeof data.text === 'string') update.text = data.text

//     if (!Object.keys(update).length) {
//         return NextResponse.json({ error: 'No valid fields' }, { status: 400 })
//     }

//     // updateMany + follow-up fetch avoids leaking existence to other users
//     const { count } = await prisma.transcript.updateMany({
//         where: { id: params.id, userId: session.user.id },
//         data: update,
//     })
//     if (count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })

//     const fresh = await prisma.transcript.findUnique({ where: { id: params.id } })
//     return NextResponse.json({ ...fresh!, createdAt: fresh!.createdAt.toISOString() })
// }

// export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
//     const session = await auth()
//     if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

//     const { count } = await prisma.transcript.deleteMany({
//         where: { id: params.id, userId: session.user.id },
//     })
//     if (count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })

//     return NextResponse.json({ ok: true })
// }
