import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import bcrypt from "bcryptjs"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const sessionRole = session.user.role
  if (!hasMinimumRole(sessionRole, "ORG_ADMIN")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { id: membershipId } = await params
  const { name, role, isActive, password } = await req.json()

  const membership = await prisma.userOrganization.findFirst({
    where: { id: membershipId, organizationId: orgId },
  })
  if (!membership) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  // Update membership role/status
  const updated = await prisma.userOrganization.update({
    where: { id: membershipId },
    data: { role: role as Role, isActive: isActive ?? true },
    include: { user: { select: { id: true, name: true, email: true, isActive: true } } },
  })

  // Update user profile fields
  const userUpdate: Record<string, unknown> = {}
  if (name !== undefined) userUpdate.name = name || null
  if (isActive !== undefined) userUpdate.isActive = isActive
  if (password) userUpdate.password = await bcrypt.hash(password, 10)

  if (Object.keys(userUpdate).length > 0) {
    await prisma.user.update({ where: { id: membership.userId }, data: userUpdate })
  }

  return NextResponse.json(updated)
}
