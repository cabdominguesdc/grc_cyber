import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role, GapType } from "@prisma/client"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { searchParams } = new URL(req.url)
  const frameworkControlId = searchParams.get("frameworkControlId")

  const gaps = await prisma.controlGap.findMany({
    where: { organizationId, ...(frameworkControlId ? { frameworkControlId } : {}) },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(gaps)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { frameworkControlId, type, description, responsibleEmail, dueDate, status } = await req.json()

  if (!frameworkControlId || !type)
    return NextResponse.json({ error: "frameworkControlId e type são obrigatórios" }, { status: 400 })

  const gap = await prisma.controlGap.create({
    data: {
      organizationId,
      frameworkControlId,
      type: type as GapType,
      description,
      responsibleEmail,
      dueDate: dueDate ? new Date(dueDate) : null,
      status: status ?? "OPEN",
    },
  })

  return NextResponse.json(gap, { status: 201 })
}
