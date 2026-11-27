import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const categories = await prisma.threatCategory.findMany({
    where: { OR: [{ organizationId: orgId }, { isSystem: true }] },
    include: {
      threats: {
        where: { OR: [{ organizationId: orgId }, { isSystem: true }] },
        orderBy: { name: "asc" },
      },
    },
    orderBy: { name: "asc" },
  })
  return NextResponse.json(categories)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const body = await req.json()
  const { entityType, ...data } = body

  if (entityType === "category") {
    const cat = await prisma.threatCategory.create({
      data: { organizationId: orgId, name: data.name, description: data.description || null, isSystem: false },
    })
    return NextResponse.json(cat, { status: 201 })
  }

  // threat
  const threat = await prisma.threat.create({
    data: {
      organizationId: orgId,
      categoryId: data.categoryId || null,
      name: data.name,
      description: data.description || null,
      source: data.source || null,
      isSystem: false,
    },
  })
  return NextResponse.json(threat, { status: 201 })
}
