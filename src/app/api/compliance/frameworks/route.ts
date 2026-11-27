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

  const body = await req.json()
  const { name, code, version, description, publisher } = body

  if (!name || !code)
    return NextResponse.json({ error: "Nome e código são obrigatórios" }, { status: 400 })

  const existing = await prisma.complianceFramework.findUnique({ where: { code } })
  if (existing)
    return NextResponse.json({ error: `Já existe uma framework com o código "${code}"` }, { status: 409 })

  const framework = await prisma.complianceFramework.create({
    data: {
      name,
      code,
      version: version || null,
      description: description || null,
      publisher: publisher || null,
      isActive: true,
    },
  })

  return NextResponse.json(framework, { status: 201 })
}
