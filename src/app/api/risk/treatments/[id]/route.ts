import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role, TreatmentType, TreatmentStatus, RiskLevel } from "@prisma/client"

function calcRiskLevel(score: number): RiskLevel {
  if (score <= 2)  return "VERY_LOW"
  if (score <= 6)  return "LOW"
  if (score <= 12) return "MEDIUM"
  if (score <= 20) return "HIGH"
  return "CRITICAL"
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const rProb = body.residualProbability ? Number(body.residualProbability) : null
  const rImpact = body.residualImpact ? Number(body.residualImpact) : null
  const rScore = rProb && rImpact ? rProb * rImpact : null
  const rLevel = rScore ? calcRiskLevel(rScore) : null

  const t = await prisma.riskTreatment.update({
    where: { id },
    data: {
      responsibleId: body.responsibleId,
      treatmentType: body.treatmentType as TreatmentType,
      title: body.title,
      description: body.description || null,
      deadline: body.deadline ? new Date(body.deadline) : null,
      sharepointUrl: body.sharepointUrl || null,
      status: body.status as TreatmentStatus,
      notes: body.notes || null,
      residualProbability: rProb,
      residualImpact: rImpact,
      residualRiskScore: rScore,
      residualRiskLevel: rLevel,
    },
    include: { responsible: { select: { id: true, name: true, email: true } } },
  })
  return NextResponse.json(t)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:delete")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  await prisma.riskTreatment.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
