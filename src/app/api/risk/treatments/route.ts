import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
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

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const riskAssessmentId = searchParams.get("riskAssessmentId")
  if (!riskAssessmentId) return NextResponse.json({ error: "riskAssessmentId required" }, { status: 400 })

  const treatments = await prisma.riskTreatment.findMany({
    where: { riskAssessmentId },
    include: { responsible: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(treatments)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json()
  const { riskAssessmentId, responsibleId, treatmentType, title, description, deadline, sharepointUrl, status, notes,
    residualProbability, residualImpact } = body

  if (!riskAssessmentId || !responsibleId || !treatmentType || !title)
    return NextResponse.json({ error: "Campos obrigatórios em falta" }, { status: 400 })

  const rProb = residualProbability ? Number(residualProbability) : null
  const rImpact = residualImpact ? Number(residualImpact) : null
  const rScore = rProb && rImpact ? rProb * rImpact : null
  const rLevel = rScore ? calcRiskLevel(rScore) : null

  const treatment = await prisma.riskTreatment.create({
    data: {
      riskAssessmentId,
      responsibleId,
      treatmentType: treatmentType as TreatmentType,
      title,
      description: description || null,
      deadline: deadline ? new Date(deadline) : null,
      sharepointUrl: sharepointUrl || null,
      status: (status as TreatmentStatus) ?? "PLANNED",
      notes: notes || null,
      residualProbability: rProb,
      residualImpact: rImpact,
      residualRiskScore: rScore,
      residualRiskLevel: rLevel,
    },
    include: { responsible: { select: { id: true, name: true, email: true } } },
  })
  return NextResponse.json(treatment, { status: 201 })
}
