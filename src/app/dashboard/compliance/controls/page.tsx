import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { ComplianceControlsClient } from "./controls-client"

async function getData(organizationId: string) {
  const [controls, users] = await Promise.all([
    prisma.organizationalControl.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { mappings: true, evidence: true } },
      },
    }),
    prisma.userOrganization.findMany({
      where: { organizationId, isActive: true },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
  ])

  return { controls, users: users.map((u) => u.user) }
}

export default async function ControlsPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")
  if (!orgId) return <p>Sem organização.</p>

  const data = await getData(orgId)
  return <ComplianceControlsClient data={data} organizationId={orgId} role={role} />
}
