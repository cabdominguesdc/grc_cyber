import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { AssetsClient } from "./assets-client"

async function getData(organizationId: string) {
  const [assets, categories, users, suppliers] = await Promise.all([
    prisma.asset.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
        _count: { select: { riskAssessments: true } },
      },
    }),
    prisma.assetCategory.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
    }),
    prisma.userOrganization.findMany({
      where: { organizationId, isActive: true },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.supplier.findMany({
      where: { organizationId, status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])
  return { assets, categories, users: users.map((u) => u.user), suppliers }
}

export default async function AssetsPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)

  return <AssetsClient data={data} organizationId={orgId} role={role} />
}
