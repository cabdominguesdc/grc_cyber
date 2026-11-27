import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import { computeNextReview } from "@/lib/evaluation-periods"
import type { Role, EvaluationPeriod } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "governance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const strategicIds: string[] = body.strategicObjectiveIds ?? []
  const period: string | null = body.evaluationPeriod || null

  // Recompute nextReviewAt from the latest evaluation when period changes
  let nextReviewAt: Date | null = null
  if (period) {
    const latest = await prisma.cyberObjectiveEvaluation.findFirst({
      where: { cybersecurityObjectiveId: id },
      orderBy: { evaluatedAt: "desc" },
      select: { evaluatedAt: true },
    })
    if (latest) nextReviewAt = computeNextReview(latest.evaluatedAt, period)
  }

  const objective = await prisma.cybersecurityObjective.update({
    where: { id },
    data: {
      code: body.code || null,
      title: body.title,
      description: body.description || null,
      owner: body.owner || null,
      status: body.status,
      kpi: body.kpi || null,
      target: body.target || null,
      evaluationPeriod: period as EvaluationPeriod | null,
      nextReviewAt,
      strategicObjectives: { set: strategicIds.map((sid) => ({ id: sid })) },
    },
    include: {
      strategicObjectives: { select: { id: true, title: true, code: true } },
    },
  })

  return NextResponse.json(objective)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "governance:delete"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  await prisma.cybersecurityObjective.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
