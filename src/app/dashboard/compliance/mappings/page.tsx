import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { MappingsClient } from "./mappings-client"

export default async function MappingsPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId ?? undefined
  const role = (session?.user?.role ?? "VIEWER")

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const [frameworks, orgControls] = await Promise.all([
    prisma.complianceFramework.findMany({
      where: {
        isActive: true,
        organizationFrameworks: { some: { organizationId: orgId, isActive: true } },
      },
      include: {
        domains: {
          orderBy: { order: "asc" },
          include: {
            controls: {
              where: { isActive: true },
              orderBy: { order: "asc" },
              include: {
                mappings: {
                  where: { organizationalControl: { organizationId: orgId } },
                  select: {
                    id: true,
                    complianceStatus: true,
                    notes: true,
                    organizationalControl: {
                      select: { id: true, code: true, title: true, status: true },
                    },
                  },
                },
                applicabilities: { where: { organizationId: orgId } },
                gaps: {
                  where: { organizationId: orgId },
                  orderBy: { createdAt: "desc" },
                },
              },
            },
          },
        },
      },
    }),
    prisma.organizationalControl.findMany({
      where: { organizationId: orgId },
      select: { id: true, code: true, title: true, status: true },
      orderBy: { code: "asc" },
    }),
  ])

  return (
    <MappingsClient
      frameworks={frameworks}
      orgControls={orgControls}
      organizationId={orgId}
      role={role}
    />
  )
}
