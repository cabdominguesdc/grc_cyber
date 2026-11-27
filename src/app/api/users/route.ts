import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import bcrypt from "bcryptjs"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const sessionRole = session.user.role
  if (!hasMinimumRole(sessionRole, "ORG_ADMIN")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const members = await prisma.userOrganization.findMany({
    where: { organizationId: orgId },
    include: { user: { select: { id: true, name: true, email: true, isActive: true, createdAt: true } } },
    orderBy: { createdAt: "asc" },
  })
  return NextResponse.json(members)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const sessionRole = session.user.role
  if (!hasMinimumRole(sessionRole, "ORG_ADMIN")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { name, email, password, role } = await req.json()
  if (!email || !password) return NextResponse.json({ error: "Email e password obrigatórios" }, { status: 400 })

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    // Associate existing user to org if not already
    const member = await prisma.userOrganization.upsert({
      where: { userId_organizationId: { userId: existing.id, organizationId: orgId } },
      update: { isActive: true, role: role ?? "VIEWER" },
      create: { userId: existing.id, organizationId: orgId, role: role ?? "VIEWER", isActive: true },
    })
    return NextResponse.json(member, { status: 201 })
  }

  const hashed = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { name: name || null, email, password: hashed, isActive: true },
  })
  const member = await prisma.userOrganization.create({
    data: { userId: user.id, organizationId: orgId, role: role ?? "VIEWER", isActive: true },
  })
  return NextResponse.json(member, { status: 201 })
}
