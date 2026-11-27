import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { SuppliersClient } from "./suppliers-client"

async function getData(organizationId: string) {
  const [suppliers, questionnaires] = await Promise.all([
    prisma.supplier.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { assessments: true } },
        assessments: {
          where: { status: "COMPLETED" },
          orderBy: { completedAt: "desc" },
          take: 1,
          select: { score: true, completedAt: true },
        },
      },
    }),
    prisma.supplierQuestionnaire.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ])

  return { suppliers, questionnaires }
}

export default async function SuppliersPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)
  return <SuppliersClient data={data} organizationId={orgId} role={role} />
}
