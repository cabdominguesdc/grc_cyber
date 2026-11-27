import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { frameworkId, code, name, description, order } = await req.json()
  if (!frameworkId || !code || !name)
    return NextResponse.json({ error: "frameworkId, código e nome são obrigatórios" }, { status: 400 })

  const domain = await prisma.frameworkDomain.create({
    data: { frameworkId, code, name, description: description || null, order: order ?? 0 },
    include: { controls: { orderBy: { order: "asc" } } },
  })
  return NextResponse.json(domain, { status: 201 })
}
