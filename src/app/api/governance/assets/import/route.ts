import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import * as XLSX from "xlsx"
import type { Role, AssetType, AssetClassification, AssetStatus } from "@prisma/client"

const VALID_TYPES = new Set(["INFORMATION","SOFTWARE","HARDWARE","SERVICE","PEOPLE","FACILITY","OTHER"])
const VALID_CLASS = new Set(["PUBLIC","INTERNAL","CONFIDENTIAL","RESTRICTED"])
const VALID_STATUS = new Set(["ACTIVE","INACTIVE","DECOMMISSIONED","UNDER_REVIEW"])

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasPermission(role, "assets:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const formData = await req.formData()
  const file = formData.get("file") as File | null
  if (!file) return NextResponse.json({ error: "Ficheiro não enviado" }, { status: 400 })

  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: "array" })
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" })
  if (!rows.length) return NextResponse.json({ error: "Ficheiro sem dados" }, { status: 400 })

  const orgUsers = await prisma.userOrganization.findMany({
    where: { organizationId: orgId, isActive: true },
    include: { user: { select: { id: true, email: true } } },
  })
  const userMap = new Map(orgUsers.map((u) => [u.user.email.toLowerCase(), u.user.id]))
  const firstUserId = orgUsers[0]?.user.id

  const orgCategories = await prisma.assetCategory.findMany({ where: { organizationId: orgId } })
  const catMap = new Map(orgCategories.map((c) => [c.name.toLowerCase(), c.id]))

  const errors: string[] = []
  let created = 0, updated = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const line = i + 2
    const name = String(row["Nome"] ?? "").trim()
    if (!name) { errors.push(`Linha ${line}: Nome é obrigatório`); continue }

    const rawType = String(row["Tipo"] ?? "INFORMATION").trim()
    const type = VALID_TYPES.has(rawType) ? rawType as AssetType : "INFORMATION" as AssetType
    const rawClass = String(row["Classificação"] ?? "INTERNAL").trim()
    const classification = VALID_CLASS.has(rawClass) ? rawClass as AssetClassification : "INTERNAL" as AssetClassification
    const rawStatus = String(row["Estado"] ?? "ACTIVE").trim()
    const status = VALID_STATUS.has(rawStatus) ? rawStatus as AssetStatus : "ACTIVE" as AssetStatus
    const criticality = Math.min(5, Math.max(1, parseInt(String(row["Criticidade"] ?? "3")) || 3))
    const manageAccessRaw = String(row["Gerir Acessos"] ?? "Não").trim().toLowerCase()
    const manageAccess = manageAccessRaw === "sim" || manageAccessRaw === "yes" || manageAccessRaw === "true" || manageAccessRaw === "1"

    const ownerEmail = String(row["Email Responsável"] ?? "").trim().toLowerCase()
    const ownerId = userMap.get(ownerEmail) ?? firstUserId
    if (!ownerId) { errors.push(`Linha ${line}: Sem utilizadores na organização`); continue }

    const tagsRaw = String(row["Tags"] ?? "").trim()
    const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : []

    const code = String(row["Código"] ?? "").trim() || null
    const data = {
      organizationId: orgId, ownerId, categoryId: null, tags, code, name,
      description: String(row["Descrição"] ?? "").trim() || null,
      type, classification, status, criticality, manageAccess,
      version: String(row["Versão"] ?? "").trim() || null,
      location: String(row["Localização"] ?? "").trim() || null,
      value: String(row["Valor"] ?? "").trim() || null,
      notes: String(row["Notas"] ?? "").trim() || null,
    }

    if (code) {
      const existing = await prisma.asset.findFirst({ where: { organizationId: orgId, code } })
      if (existing) { await prisma.asset.update({ where: { id: existing.id }, data }); updated++ }
      else { await prisma.asset.create({ data }); created++ }
    } else {
      await prisma.asset.create({ data }); created++
    }
  }

  return NextResponse.json({ created, updated, errors })
}
