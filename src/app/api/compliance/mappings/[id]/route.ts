import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:delete"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const mapping = await prisma.controlMapping.findUnique({
    where: { id },
    include: { organizationalControl: { select: { organizationId: true } } },
  })

  if (!mapping || mapping.organizationalControl.organizationId !== organizationId)
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  await prisma.controlMapping.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
