import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { FrameworksAdminClient } from "./frameworks-admin-client"

export default async function FrameworksAdminPage() {
  const session = await auth()
  const role = (session?.user?.role ?? "VIEWER")

  const frameworks = await prisma.complianceFramework.findMany({
    orderBy: { name: "asc" },
    include: {
      domains: {
        orderBy: { order: "asc" },
        include: {
          controls: { orderBy: { order: "asc" } },
        },
      },
    },
  })

  return <FrameworksAdminClient frameworks={frameworks} role={role} />
}
