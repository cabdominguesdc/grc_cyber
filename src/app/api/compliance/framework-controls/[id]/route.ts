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
  const { code, title, description, guidance, isMandatory, isActive, order } = await req.json()

  const control = await prisma.frameworkControl.update({
    where: { id },
    data: {
      code, title,
      description: description || null,
      guidance: guidance || null,
      isMandatory: isMandatory ?? true,
      isActive: isActive ?? true,
      order: order ?? 0,
    },
  })
  return NextResponse.json(control)
}
