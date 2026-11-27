import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import * as XLSX from "xlsx"

const GAP_TYPE_LABEL: Record<string, string> = {
  DOCUMENTAL: "Documental",
  TECHNOLOGICAL: "Tecnológico",
  PROCESSUAL: "Processual",
}

const GAP_STATUS_LABEL: Record<string, string> = {
  OPEN: "Aberto",
  IN_PROGRESS: "Em tratamento",
  RESOLVED: "Resolvido",
  CLOSED: "Encerrado",
}

const COMPLIANCE_LABEL: Record<string, string> = {
  COMPLIANT: "Conforme",
  PARTIALLY_COMPLIANT: "Parcialmente Conforme",
  NON_COMPLIANT: "Não Conforme",
  NOT_APPLICABLE: "N/A",
  NOT_ASSESSED: "Por Avaliar",
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const organizationId = session.user.organizationId
  if (!organizationId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { searchParams } = new URL(req.url)
  const frameworkId = searchParams.get("frameworkId")

  if (!frameworkId)
    return NextResponse.json({ error: "frameworkId é obrigatório" }, { status: 400 })

  const framework = await prisma.complianceFramework.findUnique({
    where: { id: frameworkId },
    include: {
      organizationFrameworks: {
        where: { organizationId },
        select: { scope: true },
      },
      domains: {
        orderBy: { order: "asc" },
        include: {
          controls: {
            where: { isActive: true },
            orderBy: { order: "asc" },
            include: {
              mappings: {
                where: { organizationalControl: { organizationId } },
                include: {
                  organizationalControl: { select: { code: true, title: true, status: true } },
                },
              },
              applicabilities: {
                where: { organizationId },
              },
              gaps: {
                where: { organizationId },
                orderBy: { createdAt: "desc" },
              },
            },
          },
        },
      },
    },
  })

  if (!framework)
    return NextResponse.json({ error: "Framework não encontrada" }, { status: 404 })

  const scope = framework.organizationFrameworks[0]?.scope ?? ""

  // Build rows for controls sheet
  const controlRows: unknown[][] = []
  const headerRow = [
    "Domínio", "Código", "Controlo", "Aplicável", "Justificação N/A",
    "Controlos Implementados", "Estado de Conformidade",
  ]
  controlRows.push(headerRow)

  for (const domain of framework.domains) {
    for (const ctrl of domain.controls) {
      const applicability = ctrl.applicabilities[0]
      const isApplicable = applicability ? applicability.isApplicable : true
      const justification = applicability?.justification ?? ""
      const mappedControls = ctrl.mappings
        .map((m) => `${m.organizationalControl.code ?? ""} ${m.organizationalControl.title}`.trim())
        .join("; ")
      const complianceStatuses = [...new Set(ctrl.mappings.map((m) => COMPLIANCE_LABEL[m.complianceStatus]))]
      const complianceText = ctrl.mappings.length === 0
        ? (isApplicable ? "Por Mapear" : "N/A")
        : complianceStatuses.join("; ")

      controlRows.push([
        `${domain.code} — ${domain.name}`,
        ctrl.code,
        ctrl.title,
        isApplicable ? "Sim" : "Não",
        isApplicable ? "" : justification,
        mappedControls,
        complianceText,
      ])
    }
  }

  // Build rows for gaps sheet
  const gapRows: unknown[][] = []
  const gapHeader = [
    "Domínio", "Controlo (Código)", "Controlo (Título)", "Tipo de Desvio",
    "Descrição", "Responsável", "Data Limite", "Estado",
  ]
  gapRows.push(gapHeader)

  for (const domain of framework.domains) {
    for (const ctrl of domain.controls) {
      for (const gap of ctrl.gaps) {
        gapRows.push([
          `${domain.code} — ${domain.name}`,
          ctrl.code,
          ctrl.title,
          GAP_TYPE_LABEL[gap.type] ?? gap.type,
          gap.description ?? "",
          gap.responsibleEmail ?? "",
          gap.dueDate ? gap.dueDate.toISOString().split("T")[0] : "",
          GAP_STATUS_LABEL[gap.status] ?? gap.status,
        ])
      }
    }
  }

  const wb = XLSX.utils.book_new()

  // Info sheet
  const infoData = [
    ["Framework", framework.name],
    ["Versão", framework.version ?? ""],
    ["Publicador", framework.publisher ?? ""],
    ["Âmbito", scope],
    ["Data de geração", new Date().toLocaleDateString("pt-PT")],
  ]
  const wsInfo = XLSX.utils.aoa_to_sheet(infoData)
  wsInfo["!cols"] = [{ wch: 20 }, { wch: 60 }]
  XLSX.utils.book_append_sheet(wb, wsInfo, "Informação")

  // SoA controls sheet
  const wsControls = XLSX.utils.aoa_to_sheet(controlRows)
  wsControls["!cols"] = [
    { wch: 35 }, { wch: 15 }, { wch: 50 }, { wch: 12 },
    { wch: 30 }, { wch: 40 }, { wch: 25 },
  ]
  XLSX.utils.book_append_sheet(wb, wsControls, "SoA — Controlos")

  // Gaps sheet
  const wsGaps = XLSX.utils.aoa_to_sheet(gapRows)
  wsGaps["!cols"] = [
    { wch: 35 }, { wch: 15 }, { wch: 40 }, { wch: 18 },
    { wch: 40 }, { wch: 30 }, { wch: 15 }, { wch: 18 },
  ]
  XLSX.utils.book_append_sheet(wb, wsGaps, "GAPS")

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })

  const safeName = framework.name.replace(/[^a-zA-Z0-9]/g, "_")
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="SoA_${safeName}.xlsx"`,
    },
  })
}
