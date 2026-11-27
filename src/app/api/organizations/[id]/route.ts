import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "SUPER_ADMIN")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const { name, nif, sector, address, isActive } = await req.json()

  const org = await prisma.organization.update({
    where: { id },
    data: { name, nif: nif || null, sector: sector || null, address: address || null, isActive: isActive ?? true },
  })
  return NextResponse.json(org)
}
