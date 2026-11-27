import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role, AccessProfile, RiskLevel } from "@prisma/client"

const VALID_PROFILES = new Set(["LIMITED", "NORMAL", "MANAGER", "ADMIN"])
const VALID_RISK = new Set(["VERY_LOW", "LOW", "MEDIUM", "HIGH", "CRITICAL"])

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const iamUserId = searchParams.get("iamUserId")
  const assetId = searchParams.get("assetId")

  const accesses = await prisma.assetAccess.findMany({
    where: {
      organizationId: orgId,
      ...(iamUserId ? { iamUserId } : {}),
      ...(assetId ? { assetId } : {}),
    },
    orderBy: { grantedAt: "desc" },
    include: {
      iamUser: { select: { id: true, name: true, email: true } },
      asset: { select: { id: true, name: true, code: true, type: true } },
    },
  })

  return NextResponse.json(accesses)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const performedById = session.user.id

  const body = await req.json()
  const { iamUserId, assetId, profile = "NORMAL", hasMfa = false, riskLevel = "LOW", observations } = body

  if (!iamUserId || !assetId) {
    return NextResponse.json({ error: "Utilizador e ativo são obrigatórios" }, { status: 400 })
  }
  if (!VALID_PROFILES.has(profile)) return NextResponse.json({ error: "Perfil inválido" }, { status: 400 })
  if (!VALID_RISK.has(riskLevel)) return NextResponse.json({ error: "Nível de risco inválido" }, { status: 400 })

  const [iamUser, asset] = await Promise.all([
    prisma.iamUser.findFirst({ where: { id: iamUserId, organizationId: orgId } }),
    prisma.asset.findFirst({ where: { id: assetId, organizationId: orgId, manageAccess: true } }),
  ])
  if (!iamUser) return NextResponse.json({ error: "Utilizador não encontrado" }, { status: 404 })
  if (!asset) return NextResponse.json({ error: "Ativo não encontrado" }, { status: 404 })

  const existing = await prisma.assetAccess.findUnique({
    where: { iamUserId_assetId: { iamUserId, assetId } },
  })

  let access
  if (existing) {
    access = await prisma.assetAccess.update({
      where: { id: existing.id },
      data: {
        profile: profile as AccessProfile,
        hasMfa,
        riskLevel: riskLevel as RiskLevel,
        observations: observations?.trim() || null,
        isActive: true,
        grantedAt: new Date(),
        revokedAt: null,
      },
      include: {
        iamUser: { select: { id: true, name: true, email: true } },
        asset: { select: { id: true, name: true, code: true, type: true } },
      },
    })
  } else {
    access = await prisma.assetAccess.create({
      data: {
        organizationId: orgId,
        iamUserId,
        assetId,
        profile: profile as AccessProfile,
        hasMfa,
        riskLevel: riskLevel as RiskLevel,
        observations: observations?.trim() || null,
      },
      include: {
        iamUser: { select: { id: true, name: true, email: true } },
        asset: { select: { id: true, name: true, code: true, type: true } },
      },
    })
  }

  await prisma.accessLog.create({
    data: {
      organizationId: orgId,
      performedById,
      iamUserId,
      assetId,
      action: "GRANT",
      profile: profile as AccessProfile,
      hasMfa,
      riskLevel: riskLevel as RiskLevel,
      observations: observations?.trim() || null,
    },
  })

  return NextResponse.json(access, { status: existing ? 200 : 201 })
}
