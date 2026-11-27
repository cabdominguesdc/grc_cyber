import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const objectives = await prisma.strategicObjective.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { cybersecurityObjectives: true } } },
  })

  return NextResponse.json(objectives)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "governance:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  const body = await req.json()

  const objective = await prisma.strategicObjective.create({
    data: {
      organizationId: orgId,
      code: body.code || null,
      title: body.title,
      description: body.description || null,
      owner: body.owner || null,
      status: body.status ?? "DRAFT",
      startDate: body.startDate ? new Date(body.startDate) : null,
      endDate: body.endDate ? new Date(body.endDate) : null,
    },
  })

  return NextResponse.json(objective, { status: 201 })
}
