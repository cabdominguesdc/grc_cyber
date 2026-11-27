import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const objectives = await prisma.cybersecurityObjective.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
    include: {
      strategicObjectives: { select: { id: true, title: true, code: true } },
    },
  })

  return NextResponse.json(objectives)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "governance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  const body = await req.json()

  const strategicIds: string[] = body.strategicObjectiveIds ?? []

  const objective = await prisma.cybersecurityObjective.create({
    data: {
      organizationId: orgId,
      code: body.code || null,
      title: body.title,
      description: body.description || null,
      owner: body.owner || null,
      status: body.status ?? "DRAFT",
      kpi: body.kpi || null,
      target: body.target || null,
      startDate: body.startDate ? new Date(body.startDate) : null,
      endDate: body.endDate ? new Date(body.endDate) : null,
      strategicObjectives: strategicIds.length
        ? { connect: strategicIds.map((id) => ({ id })) }
        : undefined,
    },
    include: {
      strategicObjectives: { select: { id: true, title: true, code: true } },
    },
  })

  return NextResponse.json(objective, { status: 201 })
}
