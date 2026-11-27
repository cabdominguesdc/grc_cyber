import { auth } from "../../../../auth"
import { prisma } from "@/lib/prisma"
import { UsersClient } from "./users-client"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export default async function UsersPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId ?? undefined
  const sessionRole = ((session?.user?.role ?? "VIEWER")) as Role

  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const [members, organizations] = await Promise.all([
    prisma.userOrganization.findMany({
      where: { organizationId: orgId },
      include: { user: { select: { id: true, name: true, email: true, isActive: true, createdAt: true } } },
      orderBy: { createdAt: "asc" },
    }),
    hasMinimumRole(sessionRole, "SUPER_ADMIN")
      ? prisma.organization.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { users: true } } } })
      : [],
  ])

  return (
    <UsersClient
      members={members}
      organizations={organizations}
      currentOrgId={orgId}
      role={sessionRole}
    />
  )
}
