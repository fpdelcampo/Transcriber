import NextAuth from 'next-auth';
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter"
import prisma from '@/lib/prisma'

export const { handlers, auth, signIn, signOut } = NextAuth({
    adapter: PrismaAdapter(prisma),
    providers: [
        GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
    ],
    secret: process.env.NEXTAUTH_SECRET,
    session: { strategy: 'jwt' as const},
    callbacks: {
        async jwt({ token, user }) {
            if (user) token.uid = user.id
            return token
        },
        async session({ session, token }) {
            if (session.user && token?.uid) {
                (session.user as any).id = token.uid as string
            }
        return session
        }
    }
});