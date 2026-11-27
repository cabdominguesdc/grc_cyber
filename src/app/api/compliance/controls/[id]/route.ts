import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "compliance:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const control = await prisma.organizationalControl.update({
    where: { id },
    data: {
      ownerId: body.ownerId,
      code: body.code || null,
      title: body.title,
      description: body.description || null,
      controlType: body.controlType || null,
      status: body.status,
      maturityLevel: body.maturityLevel,
      notes: body.notes || null,
    },
  })
  return NextResponse.json(control)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "compliance:delete")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  await prisma.organizationalControl.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
