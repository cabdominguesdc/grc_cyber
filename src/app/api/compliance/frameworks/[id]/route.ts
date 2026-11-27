import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const { name, code, version, description, publisher, isActive } = await req.json()

  const fw = await prisma.complianceFramework.update({
    where: { id },
    data: {
      name, code, version: version || null,
      description: description || null,
      publisher: publisher || null,
      isActive: isActive ?? true,
    },
  })
  return NextResponse.json(fw)
}
