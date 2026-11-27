import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasMinimumRole } from "@/lib/rbac"
import * as XLSX from "xlsx"
import type { Role } from "@prisma/client"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const role = session.user.role
  if (!hasMinimumRole(role, "CISO")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id: frameworkId } = await params

  const framework = await prisma.complianceFramework.findUnique({ where: { id: frameworkId } })
  if (!framework) return NextResponse.json({ error: "Framework não encontrada" }, { status: 404 })

  const formData = await req.formData()
  const file = formData.get("file") as File | null
  if (!file) return NextResponse.json({ error: "Ficheiro não enviado" }, { status: 400 })

  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: "array" })
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" })
  if (!rows.length) return NextResponse.json({ error: "Ficheiro sem dados" }, { status: 400 })

  const errors: string[] = []
  let domainsCreated = 0, domainsUpdated = 0, controlsCreated = 0, controlsUpdated = 0

  // Cache domains by code to avoid duplicate lookups
  const domainCache = new Map<string, string>()

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const line = i + 2

    const domainCode = String(row["Domínio Código"] ?? "").trim()
    const domainName = String(row["Domínio Nome"] ?? "").trim()
    const ctrlCode = String(row["Controlo Código"] ?? "").trim()
    const ctrlTitle = String(row["Controlo Título"] ?? "").trim()

    if (!domainCode || !domainName) { errors.push(`Linha ${line}: Domínio Código e Nome são obrigatórios`); continue }
    if (!ctrlCode || !ctrlTitle) { errors.push(`Linha ${line}: Controlo Código e Título são obrigatórios`); continue }

    const domainOrder = parseInt(String(row["Domínio Ordem"] ?? "0")) || 0
    const ctrlOrder = parseInt(String(row["Controlo Ordem"] ?? "0")) || 0
    const isMandatoryStr = String(row["Obrigatório"] ?? "Sim").toLowerCase()
    const isMandatory = isMandatoryStr !== "não" && isMandatoryStr !== "nao" && isMandatoryStr !== "no" && isMandatoryStr !== "false"

    // Upsert domain
    let domainId = domainCache.get(domainCode)
    if (!domainId) {
      const existing = await prisma.frameworkDomain.findFirst({ where: { frameworkId, code: domainCode } })
      if (existing) {
        await prisma.frameworkDomain.update({ where: { id: existing.id }, data: { name: domainName, order: domainOrder } })
        domainId = existing.id
        domainsUpdated++
      } else {
        const created = await prisma.frameworkDomain.create({
          data: { frameworkId, code: domainCode, name: domainName, order: domainOrder },
        })
        domainId = created.id
        domainsCreated++
      }
      domainCache.set(domainCode, domainId)
    }

    // Upsert control
    const existingCtrl = await prisma.frameworkControl.findFirst({ where: { domainId, code: ctrlCode } })
    const ctrlData = {
      domainId, code: ctrlCode, title: ctrlTitle,
      description: String(row["Descrição"] ?? "").trim() || null,
      guidance: String(row["Orientação"] ?? "").trim() || null,
      isMandatory, order: ctrlOrder,
    }
    if (existingCtrl) {
      await prisma.frameworkControl.update({ where: { id: existingCtrl.id }, data: ctrlData })
      controlsUpdated++
    } else {
      await prisma.frameworkControl.create({ data: ctrlData })
      controlsCreated++
    }
  }

  return NextResponse.json({ domainsCreated, domainsUpdated, controlsCreated, controlsUpdated, errors })
}
