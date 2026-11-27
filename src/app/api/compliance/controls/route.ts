import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const controls = await prisma.organizationalControl.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
    include: { owner: { select: { id: true, name: true, email: true } }, _count: { select: { mappings: true, evidence: true } } },
  })
  return NextResponse.json(controls)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  const body = await req.json()

  const control = await prisma.organizationalControl.create({
    data: {
      organizationId: orgId,
      ownerId: body.ownerId,
      code: body.code || null,
      title: body.title,
      description: body.description || null,
      controlType: body.controlType || null,
      status: body.status ?? "PLANNED",
      maturityLevel: body.maturityLevel ?? "L1_INITIAL",
      notes: body.notes || null,
    },
  })
  return NextResponse.json(control, { status: 201 })
}
