import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "SUPER_ADMIN")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgs = await prisma.organization.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true } } },
  })
  return NextResponse.json(orgs)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "SUPER_ADMIN")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { name, nif, sector, address } = await req.json()
  if (!name) return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 })

  const org = await prisma.organization.create({
    data: { name, nif: nif || null, sector: sector || null, address: address || null },
  })
  return NextResponse.json(org, { status: 201 })
}
