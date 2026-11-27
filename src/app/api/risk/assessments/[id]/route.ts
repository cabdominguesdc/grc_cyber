import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const assessment = await prisma.riskAssessment.update({
    where: { id },
    data: {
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
      status: body.status,
      notes: body.notes || null,
    },
  })

  return NextResponse.json(assessment)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:delete")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  await prisma.riskAssessment.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
