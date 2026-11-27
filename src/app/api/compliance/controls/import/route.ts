import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import * as XLSX from "xlsx"
import type { Role, ControlStatus, MaturityLevel } from "@prisma/client"

const VALID_STATUS = new Set(["PLANNED", "PARTIAL", "IMPLEMENTED", "NOT_APPLICABLE"])
const VALID_MATURITY = new Set([
  "L0_NOT_EXISTING", "L1_INITIAL", "L2_REPEATABLE",
  "L3_DEFINED", "L4_MANAGED", "L5_OPTIMIZING",
])

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "compliance:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const formData = await req.formData()
  const file = formData.get("file") as File | null
  if (!file) return NextResponse.json({ error: "Ficheiro não enviado" }, { status: 400 })

  const arrayBuffer = await file.arrayBuffer()
  const wb = XLSX.read(arrayBuffer, { type: "array" })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" })

  if (rows.length === 0) return NextResponse.json({ error: "Ficheiro sem dados" }, { status: 400 })

  // Build user lookup map (email → id) for this org
  const orgUsers = await prisma.userOrganization.findMany({
    where: { organizationId: orgId, isActive: true },
    include: { user: { select: { id: true, email: true } } },
  })
  const userMap = new Map(orgUsers.map((u) => [u.user.email.toLowerCase(), u.user.id]))
  const firstUserId = orgUsers[0]?.user.id

  const errors: string[] = []
  let created = 0
  let updated = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const lineNum = i + 2 // 1-indexed + header

    const title = String(row["Título"] ?? "").trim()
    if (!title) { errors.push(`Linha ${lineNum}: Título é obrigatório`); continue }

    const rawStatus = String(row["Estado"] ?? "PLANNED").trim()
    const status = VALID_STATUS.has(rawStatus) ? rawStatus as ControlStatus : "PLANNED"

    const rawMaturity = String(row["Maturidade"] ?? "L1_INITIAL").trim()
    const maturityLevel = VALID_MATURITY.has(rawMaturity) ? rawMaturity as MaturityLevel : "L1_INITIAL"

    const ownerEmail = String(row["Email Responsável"] ?? "").trim().toLowerCase()
    const ownerId = userMap.get(ownerEmail) ?? firstUserId
    if (!ownerId) { errors.push(`Linha ${lineNum}: Nenhum utilizador encontrado`); continue }

    const code = String(row["Código"] ?? "").trim() || null

    const data = {
      organizationId: orgId,
      ownerId,
      code,
      title,
      description: String(row["Descrição"] ?? "").trim() || null,
      controlType: String(row["Tipo"] ?? "").trim() || null,
      status,
      maturityLevel,
      notes: String(row["Notas"] ?? "").trim() || null,
    }

    // Upsert by code if code present, otherwise always create
    if (code) {
      const existing = await prisma.organizationalControl.findFirst({
        where: { organizationId: orgId, code },
      })
      if (existing) {
        await prisma.organizationalControl.update({ where: { id: existing.id }, data })
        updated++
      } else {
        await prisma.organizationalControl.create({ data })
        created++
      }
    } else {
      await prisma.organizationalControl.create({ data })
      created++
    }
  }

  return NextResponse.json({ created, updated, errors })
}
