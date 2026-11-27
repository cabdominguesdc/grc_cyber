import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { VulnerabilitiesClient } from "@/app/dashboard/risk/vulnerabilities/vulnerabilities-client"

export default async function SettingsVulnerabilitiesPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId ?? undefined
  const role = (session?.user?.role ?? "VIEWER")
  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const vulnerabilities = await prisma.vulnerability.findMany({
    where: { OR: [{ organizationId: orgId }, { isSystem: true }] },
    orderBy: { name: "asc" },
  })

  return <VulnerabilitiesClient vulnerabilities={vulnerabilities} orgId={orgId} role={role} />
}
