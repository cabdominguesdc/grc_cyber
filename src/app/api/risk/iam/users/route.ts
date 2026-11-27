import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const users = await prisma.iamUser.findMany({
    where: { organizationId: orgId },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { accesses: { where: { isActive: true } } } },
    },
  })

  return NextResponse.json(users)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const body = await req.json()
  const { name, email } = body

  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json({ error: "Nome e email são obrigatórios" }, { status: 400 })
  }

  const existing = await prisma.iamUser.findUnique({
    where: { organizationId_email: { organizationId: orgId, email: email.trim().toLowerCase() } },
  })
  if (existing) {
    return NextResponse.json({ error: "Já existe um utilizador com este email" }, { status: 409 })
  }

  const user = await prisma.iamUser.create({
    data: {
      organizationId: orgId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
    },
  })

  return NextResponse.json(user, { status: 201 })
}
