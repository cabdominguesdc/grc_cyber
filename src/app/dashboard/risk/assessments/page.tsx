import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { RiskAssessmentsClient } from "./risk-assessments-client"

async function getData(organizationId: string) {
  const [assessments, assets, threats, vulnerabilities, users] = await Promise.all([
    prisma.riskAssessment.findMany({
      where: { organizationId },
      orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }],
      include: {
        asset: { select: { id: true, name: true, type: true } },
        threat: { select: { id: true, name: true } },
        vulnerability: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { treatments: true } },
      },
    }),
    prisma.asset.findMany({ where: { organizationId, status: "ACTIVE" }, select: { id: true, name: true, type: true } }),
    prisma.threat.findMany({ where: { OR: [{ organizationId }, { isSystem: true }], isActive: true }, select: { id: true, name: true } }),
    prisma.vulnerability.findMany({ where: { OR: [{ organizationId }, { isSystem: true }], isActive: true }, select: { id: true, name: true } }),
    prisma.userOrganization.findMany({
      where: { organizationId, isActive: true },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
  ])

  return {
    assessments,
    assets,
    threats,
    vulnerabilities,
    users: users.map((u) => u.user),
  }
}

export default async function RiskAssessmentsPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)
  return <RiskAssessmentsClient data={data} organizationId={orgId} role={role} />
}
