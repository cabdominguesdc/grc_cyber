import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { frameworkScore, complianceBreakdown, classifyControl, controlScore } from "@/lib/compliance-score"
import type { ComplianceClass } from "@/lib/compliance-score"

function esc(s: unknown): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

const COMPLIANCE_LABEL: Record<string, string> = {
  COMPLIANT: "Conforme", PARTIALLY_COMPLIANT: "Parcialmente Conforme",
  NON_COMPLIANT: "Não Conforme", NOT_APPLICABLE: "N/A", NOT_ASSESSED: "Por Avaliar",
}
const COMPLIANCE_COLOR: Record<string, string> = {
  COMPLIANT: "#16a34a", PARTIALLY_COMPLIANT: "#ca8a04",
  NON_COMPLIANT: "#dc2626", NOT_APPLICABLE: "#94a3b8", NOT_ASSESSED: "#64748b",
}
const GAP_TYPE_LABEL: Record<string, string> = { DOCUMENTAL: "Documental", TECHNOLOGICAL: "Tecnológico", PROCESSUAL: "Processual" }
const GAP_STATUS_LABEL: Record<string, string> = { OPEN: "Aberto", IN_PROGRESS: "Em tratamento", RESOLVED: "Resolvido", CLOSED: "Encerrado" }
const GAP_STATUS_COLOR: Record<string, string> = { OPEN: "#dc2626", IN_PROGRESS: "#ca8a04", RESOLVED: "#16a34a", CLOSED: "#94a3b8" }

function pct(n: number, total: number) { return total === 0 ? 0 : Math.round(n / total * 100) }

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { searchParams } = new URL(req.url)
  const frameworkId = searchParams.get("frameworkId")

  const orgName = (await prisma.organization.findUnique({ where: { id: orgId }, select: { name: true } }))?.name ?? "Organização"

  const fwQuery = frameworkId
    ? { id: frameworkId }
    : undefined

  const frameworks = await prisma.complianceFramework.findMany({
    where: {
      isActive: true,
      ...(fwQuery),
      organizationFrameworks: { some: { organizationId: orgId, isActive: true } },
    },
    include: {
      organizationFrameworks: { where: { organizationId: orgId }, select: { scope: true } },
      domains: {
        orderBy: { order: "asc" },
        include: {
          controls: {
            where: { isActive: true },
            orderBy: { order: "asc" },
            include: {
              mappings: {
                where: { organizationalControl: { organizationId: orgId } },
                include: { organizationalControl: { select: { code: true, title: true, status: true } } },
              },
              applicabilities: { where: { organizationId: orgId } },
              gaps: { where: { organizationId: orgId }, orderBy: { createdAt: "desc" } },
            },
          },
        },
      },
    },
  })

  const today = new Date().toLocaleDateString("pt-PT")

  let html = `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Relatório de Conformidade — ${esc(orgName)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#1e293b;background:#fff;padding:32px}
  h1{font-size:22px;margin-bottom:4px}h2{font-size:17px;margin:24px 0 10px;padding-bottom:6px;border-bottom:2px solid #e2e8f0}
  h3{font-size:14px;margin:16px 0 6px;color:#475569}h4{font-size:12px;color:#64748b;margin:10px 0 4px;text-transform:uppercase;letter-spacing:.05em}
  .meta{color:#64748b;font-size:12px;margin-bottom:32px}
  .card{border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin-bottom:16px}
  .dashboard{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:24px}
  .stat{border:1px solid #e2e8f0;border-radius:8px;padding:14px;text-align:center}
  .stat .val{font-size:28px;font-weight:700;line-height:1.1}
  .stat .lbl{font-size:11px;color:#64748b;margin-top:2px}
  .progress-bar{height:8px;background:#f1f5f9;border-radius:4px;overflow:hidden;margin:4px 0}
  .progress-fill{height:100%;border-radius:4px}
  table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
  th{background:#f8fafc;padding:8px 10px;text-align:left;font-weight:600;color:#475569;border-bottom:2px solid #e2e8f0}
  td{padding:7px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top}
  tr:hover td{background:#f8fafc}
  .badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;color:#fff}
  .tag{display:inline-block;padding:1px 6px;border-radius:3px;font-size:11px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569}
  .section-title{background:#f1f5f9;padding:8px 10px;font-weight:600;font-size:13px;border-radius:4px;margin:12px 0 6px}
  .gap-row{background:#fff9f0;border-left:3px solid #f59e0b;padding:6px 10px;margin:4px 0;border-radius:2px;font-size:12px}
  .na-row td{color:#94a3b8;font-style:italic}
  @media print{.page-break{page-break-before:always}}
</style>
</head>
<body>
<h1>Relatório de Conformidade</h1>
<div class="meta">${esc(orgName)} · Gerado em ${esc(today)}</div>`

  for (const fw of frameworks) {
    const allControls = fw.domains.flatMap((d) => d.controls)
    const total = allControls.length
    let applicable = 0, notApplicable = 0, notSet = 0
    for (const c of allControls) {
      const ap = c.applicabilities[0]
      if (!ap) notSet++; else if (ap.isApplicable) applicable++; else notApplicable++
    }
    const appControls = allControls.filter((c) => { const ap = c.applicabilities[0]; return !ap || ap.isApplicable })
    const mapped = appControls.filter((c) => c.mappings.length > 0).length
    // New formula: no-mapping=0, each active gap −30%
    const complianceCounts = complianceBreakdown(allControls)
    const score = frameworkScore(allControls)
    const allGaps = allControls.flatMap((c) => c.gaps)
    const openGaps = allGaps.filter((g) => g.status === "OPEN" || g.status === "IN_PROGRESS").length
    const scope = fw.organizationFrameworks[0]?.scope

    html += `<h2>${esc(fw.name)}${fw.version ? ` v${esc(fw.version)}` : ""}</h2>`
    if (scope) html += `<p style="font-size:12px;color:#64748b;margin-bottom:12px"><strong>Âmbito:</strong> ${esc(scope)}</p>`

    // Dashboard
    html += `<div class="dashboard">
      <div class="stat"><div class="val" style="color:#2563eb">${total}</div><div class="lbl">Total de Requisitos</div></div>
      <div class="stat"><div class="val" style="color:#16a34a">${score !== null ? score + "%" : "N/A"}</div><div class="lbl">Score Conformidade</div></div>
      <div class="stat"><div class="val" style="color:#0891b2">${mapped}/${appControls.length}</div><div class="lbl">Requisitos Mapeados</div></div>
      <div class="stat"><div class="val" style="color:${openGaps > 0 ? "#dc2626" : "#16a34a"}">${openGaps}</div><div class="lbl">GAPs por Resolver</div></div>
    </div>`

    // Compliance breakdown
    html += `<h4>Distribuição de Conformidade</h4><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:16px">`
    for (const [k, lbl] of [["COMPLIANT","Conforme"],["PARTIALLY_COMPLIANT","Parcial"],["NON_COMPLIANT","Não Conforme"],["NOT_ASSESSED","Por Avaliar"],["NOT_APPLICABLE","N/A"]] as [ComplianceClass, string][]) {
      html += `<div style="text-align:center;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px">
        <div style="font-size:20px;font-weight:700;color:${COMPLIANCE_COLOR[k]}">${complianceCounts[k] ?? 0}</div>
        <div style="font-size:11px;color:#64748b">${lbl}</div>
      </div>`
    }
    html += `</div>`

    // Applicability summary
    html += `<h4>Aplicabilidade</h4>
    <div style="display:flex;gap:16px;font-size:12px;margin-bottom:16px;align-items:center">
      <span style="color:#16a34a">✓ Aplicáveis: <strong>${applicable}</strong> (${pct(applicable, total)}%)</span>
      <span style="color:#94a3b8">✗ N/A: <strong>${notApplicable}</strong></span>
      <span style="color:#f59e0b">? Não definidos: <strong>${notSet}</strong></span>
    </div>`

    // GAPs summary
    if (allGaps.length > 0) {
      html += `<h4>Resumo de GAPs (${allGaps.length} total)</h4>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px">`
      for (const [k, lbl] of [["OPEN","Aberto"],["IN_PROGRESS","Em tratamento"],["RESOLVED","Resolvido"],["CLOSED","Encerrado"]]) {
        const n = allGaps.filter((g) => g.status === k).length
        if (n > 0) html += `<span class="badge" style="background:${GAP_STATUS_COLOR[k]}">${lbl}: ${n}</span>`
      }
      html += `</div>`
    }

    // Detail per domain
    html += `<h3>Detalhe por Domínio</h3>
    <p style="font-size:11px;color:#64748b;margin-bottom:8px">
      Fórmula: sem mapeamento = 0% · cada GAP activo (Aberto/Em tratamento) penaliza −30% · score final = base − penalização (mín. 0%)
    </p>`
    for (const domain of fw.domains) {
      html += `<div class="section-title">${esc(domain.code)} — ${esc(domain.name)}</div>`
      html += `<table><thead><tr>
        <th style="width:10%">Código</th>
        <th style="width:24%">Requisito</th>
        <th style="width:6%">Aplic.</th>
        <th style="width:20%">Controlos Mapeados</th>
        <th style="width:10%">Base</th>
        <th style="width:10%">Penaliz.</th>
        <th style="width:8%">Score</th>
        <th style="width:12%">GAPs</th>
      </tr></thead><tbody>`

      for (const ctrl of domain.controls) {
        const ap = ctrl.applicabilities[0]
        const isApplicable = !ap || ap.isApplicable
        const rowClass = !isApplicable ? " class=\"na-row\"" : ""

        // Compute scores for this control
        const rawScore = controlScore(ctrl)          // null = N/A, 0..1
        const classification = classifyControl(ctrl)
        const classColor = COMPLIANCE_COLOR[classification] ?? "#64748b"
        const classLabel = COMPLIANCE_LABEL[classification] ?? classification

        const activeGaps = ctrl.gaps.filter(
          (g) => g.status === "OPEN" || g.status === "IN_PROGRESS"
        ).length

        let baseScore = "—"
        let penaltyStr = "—"
        let finalScoreStr: string

        if (rawScore === null) {
          finalScoreStr = `<span style="color:#94a3b8">N/A</span>`
        } else if (ctrl.mappings.length === 0) {
          baseScore = "0%"
          penaltyStr = "—"
          finalScoreStr = `<strong style="color:#dc2626">0%</strong>`
        } else {
          const base = ctrl.mappings.reduce((s, m) => {
            if (m.complianceStatus === "COMPLIANT") return s + 1
            if (m.complianceStatus === "PARTIALLY_COMPLIANT") return s + 0.5
            return s
          }, 0) / ctrl.mappings.length
          baseScore = `${Math.round(base * 100)}%`
          penaltyStr = activeGaps > 0 ? `<span style="color:#dc2626">−${activeGaps * 30}%</span>` : "—"
          const finalPct = Math.round(rawScore * 100)
          finalScoreStr = `<strong style="color:${classColor}">${finalPct}%</strong>`
        }

        const mappedStr = ctrl.mappings
          .map((m) => esc((m.organizationalControl?.code ? m.organizationalControl.code + " — " : "") + (m.organizationalControl?.title ?? "")))
          .join("<br/>") || (isApplicable ? '<span style="color:#dc2626">Sem mapeamento</span>' : "—")

        const gapsStr = ctrl.gaps.length === 0 ? "—" : ctrl.gaps.map((g) => {
          const isActive = g.status === "OPEN" || g.status === "IN_PROGRESS"
          return `<div class="gap-row" style="${isActive ? "border-left-color:#dc2626" : "border-left-color:#94a3b8;opacity:.7"}">
            <strong>${esc(GAP_TYPE_LABEL[g.type])}</strong> · <span style="color:${GAP_STATUS_COLOR[g.status]}">${esc(GAP_STATUS_LABEL[g.status])}</span>
            ${g.responsibleEmail ? ` · ${esc(g.responsibleEmail)}` : ""}
            ${g.dueDate ? ` · ${new Date(g.dueDate).toLocaleDateString("pt-PT")}` : ""}
          </div>`
        }).join("")

        html += `<tr${rowClass}>
          <td><span class="tag">${esc(ctrl.code)}</span></td>
          <td>${esc(ctrl.title)}</td>
          <td style="text-align:center">${isApplicable ? "✓" : "✗"}</td>
          <td>${mappedStr}</td>
          <td style="text-align:center;color:#64748b">${baseScore}</td>
          <td style="text-align:center">${penaltyStr}</td>
          <td style="text-align:center">${finalScoreStr}</td>
          <td>${gapsStr}</td>
        </tr>`
      }
      html += `</tbody></table>`
    }

    // Formula footnote
    html += `<div style="font-size:11px;color:#94a3b8;margin-top:8px;padding:8px;background:#f8fafc;border-radius:4px">
      <strong>Nota metodológica:</strong> Score = Base − (Nº GAPs activos × 30%), mínimo 0%.
      GAPs com estado "Resolvido" ou "Encerrado" não penalizam.
      Requisitos sem qualquer mapeamento de controlos contam como 0% (incumprimento total).
    </div>`
    html += `<div class="page-break"></div>`
  }

  html += `</body></html>`

  const fwName = frameworks.length === 1 ? frameworks[0].name.replace(/[^a-zA-Z0-9]/g, "_") : "Todos"
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="Relatorio_Conformidade_${fwName}.html"`,
    },
  })
}
