import { auth } from "../../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { AssessmentClient } from "./assessment-client"

async function getData(assessmentId: string, organizationId: string) {
  return prisma.supplierAssessment.findFirst({
    where: { id: assessmentId, organizationId },
    include: {
      supplier: { select: { id: true, name: true } },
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
}

export default async function AssessmentPage({
  params,
}: {
  params: Promise<{ id: string; assessmentId: string }>
}) {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const { assessmentId } = await params
  const assessment = await getData(assessmentId, orgId)

  if (!assessment) notFound()

  return <AssessmentClient assessment={assessment} role={role} />
}
