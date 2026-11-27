import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { ComplianceFrameworksClient } from "./frameworks-client"

async function getData(organizationId: string) {
  const [frameworks, subscriptions] = await Promise.all([
    prisma.complianceFramework.findMany({
      where: { isActive: true },
      include: {
        _count: { select: { domains: true } },
        domains: {
          include: { _count: { select: { controls: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.organizationFramework.findMany({
      where: { organizationId },
      select: { frameworkId: true, isActive: true, scope: true },
    }),
  ])

  const subscriptionMap = new Map(subscriptions.map((s) => [s.frameworkId, s]))

  return {
    frameworks: frameworks.map((f) => {
      const sub = subscriptionMap.get(f.id)
      return {
        ...f,
        totalControls: f.domains.reduce((sum, d) => sum + d._count.controls, 0),
        subscribed: sub?.isActive ?? false,
        scope: sub?.scope ?? null,
      }
    }),
  }
}

export default async function FrameworksPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)
  return <ComplianceFrameworksClient data={data} organizationId={orgId} role={role} />
}
