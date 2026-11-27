import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { frameworkControlId, organizationalControlId, complianceStatus, notes } = await req.json()

  if (!frameworkControlId || !organizationalControlId)
    return NextResponse.json({ error: "frameworkControlId e organizationalControlId são obrigatórios" }, { status: 400 })

  const orgControl = await prisma.organizationalControl.findFirst({
    where: { id: organizationalControlId, organizationId },
  })
  if (!orgControl) return NextResponse.json({ error: "Controlo não encontrado" }, { status: 404 })

  const mapping = await prisma.controlMapping.upsert({
    where: {
      organizationalControlId_frameworkControlId: {
        organizationalControlId,
        frameworkControlId,
      },
    },
    update: {
      complianceStatus: complianceStatus ?? "NOT_ASSESSED",
      notes,
      assessedAt: new Date(),
    },
    create: {
      organizationalControlId,
      frameworkControlId,
      complianceStatus: complianceStatus ?? "NOT_ASSESSED",
      notes,
      assessedAt: new Date(),
    },
    include: {
      organizationalControl: { select: { id: true, code: true, title: true, status: true } },
    },
  })

  return NextResponse.json(mapping, { status: 201 })
}
