import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const existing = await prisma.iamUser.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  const body = await req.json()
  const { name, email, isActive } = body

  if (email && email.trim().toLowerCase() !== existing.email) {
    const conflict = await prisma.iamUser.findUnique({
      where: { organizationId_email: { organizationId: orgId, email: email.trim().toLowerCase() } },
    })
    if (conflict) return NextResponse.json({ error: "Já existe um utilizador com este email" }, { status: 409 })
  }

  const updated = await prisma.iamUser.update({
    where: { id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      ...(email !== undefined && { email: email.trim().toLowerCase() }),
      ...(isActive !== undefined && { isActive }),
    },
  })

  return NextResponse.json(updated)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const existing = await prisma.iamUser.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  await prisma.iamUser.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
