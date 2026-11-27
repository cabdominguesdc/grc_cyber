import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { ObjectivesClient } from "../objectives/objectives-client"

async function getData(organizationId: string) {
  const [strategic, cyber] = await Promise.all([
    prisma.strategicObjective.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { cybersecurityObjectives: true } } },
    }),
    prisma.cybersecurityObjective.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        strategicObjectives: { select: { id: true, title: true, code: true } },
        _count: { select: { evaluations: true } },
      },
    }),
  ])
  return { strategic, cyber }
}

export default async function CyberObjectivesPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)
  return <ObjectivesClient data={data} organizationId={orgId} role={role} initialTab="cyber" />
}
