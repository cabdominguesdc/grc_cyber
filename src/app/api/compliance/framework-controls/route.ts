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

  const { domainId, code, title, description, guidance, isMandatory, order } = await req.json()
  if (!domainId || !code || !title)
    return NextResponse.json({ error: "domainId, código e título são obrigatórios" }, { status: 400 })

  const control = await prisma.frameworkControl.create({
    data: {
      domainId, code, title,
      description: description || null,
      guidance: guidance || null,
      isMandatory: isMandatory ?? true,
      isActive: true,
      order: order ?? 0,
    },
  })
  return NextResponse.json(control, { status: 201 })
}
