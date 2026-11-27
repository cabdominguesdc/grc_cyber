import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import { computeNextReview } from "@/lib/evaluation-periods"
import type { Role } from "@prisma/client"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const evaluations = await prisma.cyberObjectiveEvaluation.findMany({
    where: { cybersecurityObjectiveId: id, organizationId: orgId },
    orderBy: { evaluatedAt: "desc" },
    include: { createdBy: { select: { id: true, name: true, email: true } } },
  })

  return NextResponse.json(evaluations)
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "governance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const userId = session.user.id
  const { id } = await params
  const body = await req.json()

  if (!body.indicator || !body.evaluatedAt)
    return NextResponse.json({ error: "indicator e evaluatedAt são obrigatórios" }, { status: 400 })

  const objective = await prisma.cybersecurityObjective.findFirst({
    where: { id, organizationId: orgId },
    select: { id: true, evaluationPeriod: true },
  })
  if (!objective)
    return NextResponse.json({ error: "Objetivo não encontrado" }, { status: 404 })

  const evaluatedAt = new Date(body.evaluatedAt)

  const [evaluation] = await prisma.$transaction([
    prisma.cyberObjectiveEvaluation.create({
      data: {
        cybersecurityObjectiveId: id,
        organizationId: orgId,
        createdById: userId,
        evaluatedAt,
        period: body.period || null,
        indicator: body.indicator,
        notes: body.notes || null,
      },
      include: { createdBy: { select: { id: true, name: true, email: true } } },
    }),
    // Recompute nextReviewAt if period is defined on the objective
    ...(objective.evaluationPeriod
      ? [prisma.cybersecurityObjective.update({
          where: { id },
          data: { nextReviewAt: computeNextReview(evaluatedAt, objective.evaluationPeriod) },
        })]
      : []),
  ])

  return NextResponse.json(evaluation, { status: 201 })
}
