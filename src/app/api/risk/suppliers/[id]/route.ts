import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const supplier = await prisma.supplier.findFirst({
    where: { id, organizationId: orgId },
    include: {
      assessments: {
        orderBy: { createdAt: "desc" },
        include: {
          questionnaire: { select: { id: true, name: true } },
          assessedBy: { select: { id: true, name: true, email: true } },
        },
      },
    },
  })

  if (!supplier) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(supplier)
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params
  const body = await req.json()

  const supplier = await prisma.supplier.updateMany({
    where: { id, organizationId: orgId },
    data: {
      name: body.name,
      nif: body.nif || null,
      email: body.email || null,
      phone: body.phone || null,
      website: body.website || null,
      sector: body.sector || null,
      criticality: body.criticality,
      status: body.status,
      notes: body.notes || null,
      requiresRiskAssessment: body.requiresRiskAssessment ?? false,
      requiresNda: body.requiresNda ?? false,
      documentationUrl: body.documentationUrl || null,
    },
  })

  return NextResponse.json(supplier)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:delete"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  await prisma.supplier.deleteMany({ where: { id, organizationId: orgId } })
  return NextResponse.json({ ok: true })
}
