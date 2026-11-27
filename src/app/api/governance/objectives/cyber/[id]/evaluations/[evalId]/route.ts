import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; evalId: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "governance:delete"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { evalId } = await params

  await prisma.cyberObjectiveEvaluation.deleteMany({
    where: { id: evalId, organizationId: orgId },
  })

  return NextResponse.json({ ok: true })
}
