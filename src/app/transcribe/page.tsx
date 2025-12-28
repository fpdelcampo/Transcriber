// // src/app/transcribe/page.tsx
// import { getServerSession } from 'next-auth';
// import { authOptions } from '../api/auth/[...nextauth]/route';
// import { redirect } from 'next/navigation';
// import TranscribeClient from '@/components/TranscribeClient';

// export default async function TranscribePage() {
//   const session = await getServerSession(authOptions);
//   if (!session) {
//     // never render page HTML for unauthenticated users
//     redirect('/login');
//   }

//   // Optionally: fetch initial transcript stubs on the server
//   const res = await fetch(`${process.env.NEXTAUTH_URL}/api/transcripts`, {
//     cache: 'no-store',
//   });
// //   const transcripts: { id: string; title: string; createdAt: string, text?: string }[] = await res.json();

//   const transcripts = await prisma?.transcript.findMany({
//     where: { userId: session.user.id as string },
//     select: { id: true, title: true, createdAt: true },
//     orderBy: { createdAt: 'desc' },
//   });

//   return (
//     <section style={{ padding: 16, maxWidth: 600, margin: '0 auto' }}>
//       <h1>Welcome, {session.user?.email}</h1>
//       {/* Client handles the “+” button, polling, etc. */}
//       <TranscribeClient initialList={transcripts} />
//     </section>
//   );
// }
// src/app/transcribe/page.tsx
import { redirect } from 'next/navigation'
import { auth } from '../../auth'
import prisma from '../../lib/prisma'
import TranscribeClient from '@/components/TranscribeClient'
import { Transcript } from '@/generated/prisma'

export const runtime = 'nodejs'
export const revalidate = 0                   // don't cache this page

export default async function TranscribePage() {
    const session = await auth();
    if (!session?.user?.id) {
        redirect('/login')                        // never render HTML for unauthenticated users
    }

    // Read directly from DB (no need to call your own API from the server)
    const transcripts = await prisma.transcript.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' },
    })

    console.log("Transcripts: ", transcripts)

    return (
        <section style={{ padding: 16, maxWidth: 600, margin: '0 auto' }}>
            <h1>Welcome, {session.user?.email}</h1>
            <TranscribeClient initialList={transcripts} />
        </section>
    )
}
