import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { ThreatsClient } from "@/app/dashboard/risk/threats/threats-client"

export default async function SettingsThreatsPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId ?? undefined
  const role = (session?.user?.role ?? "VIEWER")
  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const categories = await prisma.threatCategory.findMany({
    where: { OR: [{ organizationId: orgId }, { isSystem: true }] },
    include: {
      threats: {
        where: { OR: [{ organizationId: orgId }, { isSystem: true }] },
        orderBy: { name: "asc" },
      },
    },
    orderBy: { name: "asc" },
  })

  return <ThreatsClient categories={categories} orgId={orgId} role={role} />
}
