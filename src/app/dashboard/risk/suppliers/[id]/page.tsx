import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { SupplierDetailClient } from "./supplier-detail-client"

async function getData(supplierId: string, organizationId: string) {
  const [supplier, questionnaires] = await Promise.all([
    prisma.supplier.findFirst({
      where: { id: supplierId, organizationId },
      include: {
        assessments: {
          orderBy: { createdAt: "desc" },
          include: {
            questionnaire: { select: { id: true, name: true } },
            assessedBy: { select: { id: true, name: true, email: true } },
            _count: { select: { answers: true } },
          },
        },
        assets: {
          where: { organizationId },
          select: {
            id: true, code: true, name: true, type: true,
            criticality: true, status: true,
            documentationUrl: true,
            category: { select: { name: true } },
          },
          orderBy: { criticality: "desc" },
        },
      },
    }),
    prisma.supplierQuestionnaire.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, _count: { select: { questions: true } } },
    }),
  ])

  return { supplier, questionnaires }
}

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const { id } = await params
  const { supplier, questionnaires } = await getData(id, orgId)

  if (!supplier) notFound()

  return (
    <SupplierDetailClient
      supplier={supplier}
      questionnaires={questionnaires}
      role={role}
    />
  )
}
