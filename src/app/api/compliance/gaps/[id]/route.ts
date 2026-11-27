import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role, GapType, GapStatus } from "@prisma/client"

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params
  const { type, description, responsibleEmail, dueDate, status } = await req.json()

  const existing = await prisma.controlGap.findFirst({ where: { id, organizationId } })
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  const gap = await prisma.controlGap.update({
    where: { id },
    data: {
      type: type as GapType,
      description,
      responsibleEmail,
      dueDate: dueDate ? new Date(dueDate) : null,
      status: status as GapStatus,
    },
  })

  return NextResponse.json(gap)
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:delete"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const existing = await prisma.controlGap.findFirst({ where: { id, organizationId } })
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  await prisma.controlGap.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
