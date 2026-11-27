import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { frameworkControlId, isApplicable, justification } = await req.json()

  if (!frameworkControlId || isApplicable === undefined)
    return NextResponse.json({ error: "frameworkControlId e isApplicable são obrigatórios" }, { status: 400 })

  const record = await prisma.frameworkControlApplicability.upsert({
    where: { organizationId_frameworkControlId: { organizationId, frameworkControlId } },
    update: { isApplicable, justification },
    create: { organizationId, frameworkControlId, isApplicable, justification },
  })

  return NextResponse.json(record)
}
