import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { assessmentId } = await params

  const assessment = await prisma.supplierAssessment.findFirst({
    where: { id: assessmentId, organizationId: orgId },
    include: {
      supplier: { select: { id: true, name: true, sector: true, criticality: true } },
      assessedBy: { select: { id: true, name: true, email: true } },
      questionnaire: {
        include: {
          questions: {
            orderBy: { num: "asc" },
            include: { options: { orderBy: { order: "asc" } } },
          },
        },
      },
      answers: {
        include: {
          question: { select: { id: true, num: true, weight: true, text: true } },
          option: { select: { id: true, label: true, score: true } },
        },
      },
    },
  })

  if (!assessment) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(assessment)
}
