import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  if (body.entityType === "category") {
    const cat = await prisma.threatCategory.update({
      where: { id },
      data: { name: body.name, description: body.description || null, isActive: body.isActive ?? true },
    })
    return NextResponse.json(cat)
  }

  const threat = await prisma.threat.update({
    where: { id },
    data: {
      categoryId: body.categoryId || null,
      name: body.name,
      description: body.description || null,
      source: body.source || null,
      isActive: body.isActive ?? true,
    },
  })
  return NextResponse.json(threat)
}
