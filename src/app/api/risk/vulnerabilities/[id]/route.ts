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
  const { name, description, cveId, isActive } = await req.json()

  const vuln = await prisma.vulnerability.update({
    where: { id },
    data: { name, description: description || null, cveId: cveId || null, isActive: isActive ?? true },
  })
  return NextResponse.json(vuln)
}
