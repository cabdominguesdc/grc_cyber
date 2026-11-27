import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const { code, name, description, order } = await req.json()

  const domain = await prisma.frameworkDomain.update({
    where: { id },
    data: { code, name, description: description || null, order: order ?? 0 },
    include: { controls: { orderBy: { order: "asc" } } },
  })
  return NextResponse.json(domain)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  await prisma.frameworkDomain.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
