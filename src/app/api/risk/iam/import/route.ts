import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import * as XLSX from "xlsx"
import type { Role, AccessProfile, RiskLevel } from "@prisma/client"

const VALID_PROFILES = new Map<string, AccessProfile>([
  ["LIMITED", "LIMITED"], ["LIMITADO", "LIMITED"],
  ["NORMAL", "NORMAL"],
  ["MANAGER", "MANAGER"], ["GESTOR", "MANAGER"],
  ["ADMIN", "ADMIN"], ["ADMINISTRADOR", "ADMIN"],
])
const VALID_RISK = new Map<string, RiskLevel>([
  ["VERY_LOW", "VERY_LOW"], ["MUITO BAIXO", "VERY_LOW"],
  ["LOW", "LOW"], ["BAIXO", "LOW"],
  ["MEDIUM", "MEDIUM"], ["MÉDIO", "MEDIUM"], ["MEDIO", "MEDIUM"],
  ["HIGH", "HIGH"], ["ALTO", "HIGH"],
  ["CRITICAL", "CRITICAL"], ["CRÍTICO", "CRITICAL"], ["CRITICO", "CRITICAL"],
])

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "risk:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const performedById = session.user.id

  const formData = await req.formData()
  const file = formData.get("file") as File | null
  if (!file) return NextResponse.json({ error: "Ficheiro não enviado" }, { status: 400 })

  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: "array" })
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    wb.Sheets[wb.SheetNames[0]],
    { defval: "" }
  )
  if (!rows.length) return NextResponse.json({ error: "Ficheiro sem dados" }, { status: 400 })

  const orgAssets = await prisma.asset.findMany({
    where: { organizationId: orgId },
    select: { id: true, name: true, code: true },
  })
  const assetByName = new Map(orgAssets.map((a) => [a.name.toLowerCase(), a.id]))
  const assetByCode = new Map(orgAssets.filter((a) => a.code).map((a) => [a.code!.toLowerCase(), a.id]))

  const errors: string[] = []
  let created = 0, updated = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const line = i + 2

    const userName = String(row["Nome Utilizador"] ?? "").trim()
    const userEmail = String(row["Email Utilizador"] ?? "").trim().toLowerCase()
    const assetRef = String(row["Código Ativo"] ?? row["Ativo"] ?? "").trim()

    if (!userName) { errors.push(`Linha ${line}: Nome Utilizador é obrigatório`); continue }
    if (!userEmail) { errors.push(`Linha ${line}: Email Utilizador é obrigatório`); continue }
    if (!assetRef) { errors.push(`Linha ${line}: Ativo é obrigatório`); continue }

    const assetId = assetByCode.get(assetRef.toLowerCase()) ?? assetByName.get(assetRef.toLowerCase())
    if (!assetId) { errors.push(`Linha ${line}: Ativo "${assetRef}" não encontrado`); continue }

    const rawProfile = String(row["Perfil"] ?? "NORMAL").trim().toUpperCase()
    const profile: AccessProfile = VALID_PROFILES.get(rawProfile) ?? "NORMAL"

    const rawRisk = String(row["Nível de Risco"] ?? "LOW").trim().toUpperCase()
    const riskLevel: RiskLevel = VALID_RISK.get(rawRisk) ?? "LOW"

    const hasMfaRaw = String(row["MFA"] ?? "Não").trim().toLowerCase()
    const hasMfa = hasMfaRaw === "sim" || hasMfaRaw === "yes" || hasMfaRaw === "true" || hasMfaRaw === "1"

    const observations = String(row["Observações"] ?? "").trim() || null

    let iamUser = await prisma.iamUser.findUnique({
      where: { organizationId_email: { organizationId: orgId, email: userEmail } },
    })
    if (!iamUser) {
      iamUser = await prisma.iamUser.create({
        data: { organizationId: orgId, name: userName, email: userEmail },
      })
    }

    const existing = await prisma.assetAccess.findUnique({
      where: { iamUserId_assetId: { iamUserId: iamUser.id, assetId } },
    })

    if (existing) {
      await prisma.assetAccess.update({
        where: { id: existing.id },
        data: { profile, hasMfa, riskLevel, observations, isActive: true, grantedAt: new Date(), revokedAt: null },
      })
      updated++
    } else {
      await prisma.assetAccess.create({
        data: { organizationId: orgId, iamUserId: iamUser.id, assetId, profile, hasMfa, riskLevel, observations },
      })
      created++
    }

    await prisma.accessLog.create({
      data: {
        organizationId: orgId,
        performedById,
        iamUserId: iamUser.id,
        assetId,
        action: "GRANT",
        profile,
        hasMfa,
        riskLevel,
        observations,
      },
    })
  }

  return NextResponse.json({ created, updated, errors })
}
