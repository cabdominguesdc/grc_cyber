import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { organizationId, frameworkId, scope } = await req.json()

  const sub = await prisma.organizationFramework.upsert({
    where: { organizationId_frameworkId: { organizationId, frameworkId } },
    update: { isActive: true, ...(scope !== undefined ? { scope } : {}) },
    create: { organizationId, frameworkId, isActive: true, scope: scope ?? null },
  })

  return NextResponse.json(sub, { status: 201 })
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { organizationId, frameworkId, scope } = await req.json()

  await prisma.organizationFramework.updateMany({
    where: { organizationId, frameworkId },
    data: { scope },
  })

  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { organizationId, frameworkId } = await req.json()

  await prisma.organizationFramework.updateMany({
    where: { organizationId, frameworkId },
    data: { isActive: false },
  })

  return NextResponse.json({ success: true })
}
