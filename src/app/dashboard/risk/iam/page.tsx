import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { IamClient } from "./iam-client"

async function getData(organizationId: string) {
  const [iamUsers, assets, accesses, logs] = await Promise.all([
    prisma.iamUser.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { accesses: { where: { isActive: true } } } },
      },
    }),
    prisma.asset.findMany({
      where: { organizationId, status: "ACTIVE", manageAccess: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, type: true },
    }),
    prisma.assetAccess.findMany({
      where: { organizationId },
      orderBy: { grantedAt: "desc" },
      include: {
        iamUser: { select: { id: true, name: true, email: true } },
        asset: { select: { id: true, name: true, code: true, type: true } },
      },
    }),
    prisma.accessLog.findMany({
      where: { organizationId },
      orderBy: { performedAt: "desc" },
      take: 200,
      include: {
        performedBy: { select: { id: true, name: true, email: true } },
        iamUser: { select: { id: true, name: true, email: true } },
      },
    }),
  ])

  return { iamUsers, assets, accesses, logs }
}

export default async function IamPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const data = await getData(orgId)
  return <IamClient data={data} organizationId={orgId} role={role} />
}
