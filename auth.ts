import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import type { Role } from "@prisma/client"

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) return null

        const { email, password } = parsed.data

        const user = await prisma.user.findUnique({
          where: { email, isActive: true },
          include: {
            organizations: {
              where: { isActive: true },
              include: { organization: true },
              take: 1,
            },
          },
        })

        if (!user || !user.password) return null

        const passwordMatch = await bcrypt.compare(password, user.password)
        if (!passwordMatch) return null

        const defaultOrg = user.organizations[0]

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          organizationId: defaultOrg?.organizationId ?? "",
          organizationName: defaultOrg?.organization?.name ?? "",
          role: defaultOrg?.role ?? "VIEWER",
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.organizationId = user.organizationId ?? ""
        token.organizationName = user.organizationName ?? ""
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? ""
        session.user.organizationId = (token.organizationId as string) ?? ""
        session.user.organizationName = (token.organizationName as string) ?? ""
        session.user.role = token.role as Role
      }
      return session
    },
  },
})
