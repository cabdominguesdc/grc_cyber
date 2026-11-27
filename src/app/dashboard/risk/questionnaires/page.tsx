import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { QuestionnairesClient } from "./questionnaires-client"

async function getData(organizationId: string) {
  return prisma.supplierQuestionnaire.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: {
      questions: {
        orderBy: { num: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
      _count: { select: { questions: true, assessments: true } },
    },
  })
}

export default async function QuestionnairesPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const questionnaires = await getData(orgId)
  return <QuestionnairesClient questionnaires={questionnaires} role={role} />
}
