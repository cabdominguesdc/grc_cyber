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

  const assessments = await prisma.riskAssessment.findMany({
    where: { organizationId: orgId },
    orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }],
    include: {
      asset: { select: { id: true, name: true, type: true } },
      threat: { select: { id: true, name: true } },
      vulnerability: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true, email: true } },
      treatments: { orderBy: { createdAt: "desc" }, take: 3 },
    },
  })

  return NextResponse.json(assessments)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  const body = await req.json()

  const assessment = await prisma.riskAssessment.create({
    data: {
      organizationId: orgId,
      assetId: body.assetId,
      threatId: body.threatId || null,
      vulnerabilityId: body.vulnerabilityId || null,
      ownerId: body.ownerId,
      code: body.code || null,
      title: body.title,
      description: body.description || null,
      probability: Number(body.probability),
      impact: Number(body.impact),
      riskScore: Number(body.riskScore),
      riskLevel: body.riskLevel,
      residualProbability: body.residualProbability != null ? Number(body.residualProbability) : null,
      residualImpact: body.residualImpact != null ? Number(body.residualImpact) : null,
      residualRiskScore: body.residualRiskScore != null ? Number(body.residualRiskScore) : null,
      residualRiskLevel: body.residualRiskLevel || null,
      residualTreatmentType: body.residualTreatmentType || null,
      residualCommunicatedAt: body.residualCommunicatedAt ? new Date(body.residualCommunicatedAt) : null,
      residualCommunicatedTo: body.residualCommunicatedTo || null,
      status: body.status ?? "IDENTIFIED",
      notes: body.notes || null,
    },
  })

  return NextResponse.json(assessment, { status: 201 })
}
