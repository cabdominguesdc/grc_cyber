import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role, AccessProfile, RiskLevel } from "@prisma/client"

const VALID_PROFILES = new Set(["LIMITED", "NORMAL", "MANAGER", "ADMIN"])
const VALID_RISK = new Set(["VERY_LOW", "LOW", "MEDIUM", "HIGH", "CRITICAL"])

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const performedById = session.user.id
  const { id } = await params

  const existing = await prisma.assetAccess.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  const body = await req.json()
  const { profile, hasMfa, riskLevel, observations, isActive } = body

  if (profile !== undefined && !VALID_PROFILES.has(profile)) {
    return NextResponse.json({ error: "Perfil inválido" }, { status: 400 })
  }
  if (riskLevel !== undefined && !VALID_RISK.has(riskLevel)) {
    return NextResponse.json({ error: "Nível de risco inválido" }, { status: 400 })
  }

  const revoking = isActive === false && existing.isActive === true

  const updated = await prisma.assetAccess.update({
    where: { id },
    data: {
      ...(profile !== undefined && { profile: profile as AccessProfile }),
      ...(hasMfa !== undefined && { hasMfa }),
      ...(riskLevel !== undefined && { riskLevel: riskLevel as RiskLevel }),
      ...(observations !== undefined && { observations: observations?.trim() || null }),
      ...(isActive !== undefined && {
        isActive,
        ...(revoking && { revokedAt: new Date() }),
      }),
    },
    include: {
      iamUser: { select: { id: true, name: true, email: true } },
      asset: { select: { id: true, name: true, code: true, type: true } },
    },
  })

  await prisma.accessLog.create({
    data: {
      organizationId: orgId,
      performedById,
      iamUserId: existing.iamUserId,
      assetId: existing.assetId,
      action: revoking ? "REVOKE" : "GRANT",
      profile: (profile ?? existing.profile) as AccessProfile,
      hasMfa: hasMfa ?? existing.hasMfa,
      riskLevel: (riskLevel ?? existing.riskLevel) as RiskLevel,
      observations: observations?.trim() || existing.observations,
    },
  })

  return NextResponse.json(updated)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const performedById = session.user.id
  const { id } = await params

  const existing = await prisma.assetAccess.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 })

  await prisma.accessLog.create({
    data: {
      organizationId: orgId,
      performedById,
      iamUserId: existing.iamUserId,
      assetId: existing.assetId,
      action: "REVOKE",
      profile: existing.profile,
      hasMfa: existing.hasMfa,
      riskLevel: existing.riskLevel,
      observations: existing.observations,
    },
  })

  await prisma.assetAccess.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
