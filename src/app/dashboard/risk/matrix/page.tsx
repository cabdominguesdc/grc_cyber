import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { RiskMatrixClient } from "./risk-matrix-client"

async function getData(organizationId: string) {
  const risks = await prisma.riskAssessment.findMany({
    where: { organizationId },
    include: {
      asset: { select: { name: true, type: true } },
      threat: { select: { name: true } },
    },
    orderBy: { riskScore: "desc" },
  })
  return { risks }
}

export default async function RiskMatrixPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)
  return <RiskMatrixClient data={data} />
}
