import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { computeAssessmentScore } from "@/lib/csv-parser"

// POST body: { answers: [{ questionId, optionId }] }
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { assessmentId } = await params
  const body = await req.json()

  const assessment = await prisma.supplierAssessment.findFirst({
    where: { id: assessmentId, organizationId: orgId },
    include: {
      questionnaire: {
        include: { questions: { include: { options: true } } },
      },
    },
  })

  if (!assessment) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (assessment.status === "COMPLETED")
    return NextResponse.json({ error: "Avaliação já concluída" }, { status: 400 })

  const answers: { questionId: string; optionId: string }[] = body.answers
  if (!Array.isArray(answers) || answers.length === 0)
    return NextResponse.json({ error: "Respostas em falta" }, { status: 400 })

  // Build a map of questionId → option for fast lookup
  const questionMap = new Map(
    assessment.questionnaire.questions.map((q) => [q.id, q])
  )

  // Validate all answers reference valid questions/options
  for (const a of answers) {
    const q = questionMap.get(a.questionId)
    if (!q) return NextResponse.json({ error: `Pergunta inválida: ${a.questionId}` }, { status: 400 })
    if (!q.options.some((o) => o.id === a.optionId))
      return NextResponse.json({ error: `Opção inválida para pergunta ${q.num}` }, { status: 400 })
  }

  // Compute score
  const scoreInputs = answers.map((a) => {
    const q = questionMap.get(a.questionId)!
    const opt = q.options.find((o) => o.id === a.optionId)!
    return { weight: q.weight, selectedScore: opt.score }
  })
  const score = computeAssessmentScore(scoreInputs)

  // Upsert answers and mark completed in a transaction
  const updated = await prisma.$transaction(async (tx) => {
    // Remove previous answers if re-submitting
    await tx.supplierAssessmentAnswer.deleteMany({ where: { assessmentId } })

    await tx.supplierAssessmentAnswer.createMany({
      data: answers.map((a) => ({
        assessmentId,
        questionId: a.questionId,
        optionId: a.optionId,
      })),
    })

    return tx.supplierAssessment.update({
      where: { id: assessmentId },
      data: {
        score,
        status: "COMPLETED",
        completedAt: new Date(),
      },
    })
  })

  return NextResponse.json(updated)
}
