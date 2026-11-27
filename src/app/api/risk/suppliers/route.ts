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

  const suppliers = await prisma.supplier.findMany({
    where: { organizationId: orgId },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { assessments: true } },
      assessments: {
        where: { status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 1,
        select: { score: true, completedAt: true, status: true },
      },
    },
  })

  return NextResponse.json(suppliers)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  const body = await req.json()

  const supplier = await prisma.supplier.create({
    data: {
      organizationId: orgId,
      name: body.name,
      nif: body.nif || null,
      email: body.email || null,
      phone: body.phone || null,
      website: body.website || null,
      sector: body.sector || null,
      criticality: body.criticality ?? "MEDIUM",
      status: body.status ?? "ACTIVE",
      notes: body.notes || null,
      requiresRiskAssessment: body.requiresRiskAssessment ?? false,
      requiresNda: body.requiresNda ?? false,
      documentationUrl: body.documentationUrl || null,
    },
  })

  return NextResponse.json(supplier, { status: 201 })
}
