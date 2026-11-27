import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const vulns = await prisma.vulnerability.findMany({
    where: { OR: [{ organizationId: orgId }, { isSystem: true }] },
    orderBy: { name: "asc" },
  })
  return NextResponse.json(vulns)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { name, description, cveId } = await req.json()
  if (!name) return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 })

  const vuln = await prisma.vulnerability.create({
    data: { organizationId: orgId, name, description: description || null, cveId: cveId || null, isSystem: false },
  })
  return NextResponse.json(vuln, { status: 201 })
}
