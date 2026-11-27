"use client"

import { useState, useMemo, useRef } from "react"
import {
  Users, Plus, Edit2, Trash2, Shield, ShieldCheck, ShieldOff,
  Filter, Download, Upload, ChevronDown, ChevronUp, AlertTriangle,
  X, Check, Eye, EyeOff, History, Search,
} from "lucide-react"
import { canWrite } from "@/lib/rbac"
import type { Role } from "@prisma/client"

// ─── Types ───────────────────────────────────────────────────────────────────

type AccessProfile = "LIMITED" | "NORMAL" | "MANAGER" | "ADMIN"
type RiskLevel = "VERY_LOW" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
type AccessAction = "GRANT" | "REVOKE"

interface IamUser {
  id: string
  name: string
  email: string
  isActive: boolean
  createdAt: Date | string
  _count: { accesses: number }
}

interface Asset {
  id: string
  name: string
  code: string | null
  type: string
}

interface AssetAccess {
  id: string
  iamUserId: string
  assetId: string
  profile: AccessProfile
  hasMfa: boolean
  riskLevel: RiskLevel
  observations: string | null
  isActive: boolean
  grantedAt: Date | string
  revokedAt: Date | string | null
  iamUser: { id: string; name: string; email: string }
  asset: { id: string; name: string; code: string | null; type: string }
}

interface AccessLog {
  id: string
  action: AccessAction
  profile: AccessProfile | null
  hasMfa: boolean | null
  riskLevel: RiskLevel | null
  observations: string | null
  performedAt: Date | string
  iamUser: { id: string; name: string; email: string }
  performedBy: { id: string; name: string | null; email: string }
  assetId: string
}

interface Props {
  data: {
    iamUsers: IamUser[]
    assets: Asset[]
    accesses: AssetAccess[]
    logs: AccessLog[]
  }
  organizationId: string
  role: string
}

// ─── Label maps ──────────────────────────────────────────────────────────────

const PROFILE_LABEL: Record<AccessProfile, string> = {
  LIMITED: "Limitado", NORMAL: "Normal", MANAGER: "Gestor", ADMIN: "Administrador",
}
const PROFILE_COLOR: Record<AccessProfile, string> = {
  LIMITED: "bg-slate-100 text-slate-700",
  NORMAL: "bg-blue-100 text-blue-700",
  MANAGER: "bg-violet-100 text-violet-700",
  ADMIN: "bg-orange-100 text-orange-700",
}
const RISK_LABEL: Record<RiskLevel, string> = {
  VERY_LOW: "Muito Baixo", LOW: "Baixo", MEDIUM: "Médio", HIGH: "Alto", CRITICAL: "Crítico",
}
const RISK_COLOR: Record<RiskLevel, string> = {
  VERY_LOW: "bg-emerald-100 text-emerald-700",
  LOW: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  HIGH: "bg-orange-100 text-orange-700",
  CRITICAL: "bg-red-100 text-red-700",
}
const ASSET_TYPE_LABEL: Record<string, string> = {
  INFORMATION: "Informação", SOFTWARE: "Software", HARDWARE: "Hardware",
  SERVICE: "Serviço", PEOPLE: "Pessoas", FACILITY: "Instalação", OTHER: "Outro",
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${className}`}>
      {label}
    </span>
  )
}

function fmtDate(d: Date | string) {
  return new Date(d).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" })
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function IamClient({ data, role }: Props) {
  const canEdit = canWrite(role as Role, "risk")

  const [iamUsers, setIamUsers] = useState<IamUser[]>(data.iamUsers)
  const [accesses, setAccesses] = useState<AssetAccess[]>(data.accesses)
  const [logs, setLogs] = useState<AccessLog[]>(data.logs)
  const assets = data.assets

  // Tabs
  const [tab, setTab] = useState<"users" | "accesses" | "logs">("users")

  // Filters
  const [filterUser, setFilterUser] = useState("")
  const [filterAsset, setFilterAsset] = useState("")

  // User form
  const [showUserForm, setShowUserForm] = useState(false)
  const [editingUser, setEditingUser] = useState<IamUser | null>(null)
  const [userForm, setUserForm] = useState({ name: "", email: "" })
  const [userLoading, setUserLoading] = useState(false)
  const [userError, setUserError] = useState("")

  // Access form
  const [showAccessForm, setShowAccessForm] = useState(false)
  const [editingAccess, setEditingAccess] = useState<AssetAccess | null>(null)
  const [accessForm, setAccessForm] = useState<{
    iamUserId: string
    assetId: string
    profile: AccessProfile
    hasMfa: boolean
    riskLevel: RiskLevel
    observations: string
  }>({ iamUserId: "", assetId: "", profile: "NORMAL", hasMfa: false, riskLevel: "LOW", observations: "" })
  const [accessLoading, setAccessLoading] = useState(false)
  const [accessError, setAccessError] = useState("")

  // Import
  const importRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null)

  // ── Filtered data ──────────────────────────────────────────────────────────

  const filteredAccesses = useMemo(() => {
    return accesses.filter((a) => {
      const matchUser = !filterUser || a.iamUserId === filterUser
      const matchAsset = !filterAsset || a.assetId === filterAsset
      return matchUser && matchAsset
    })
  }, [accesses, filterUser, filterAsset])

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchUser = !filterUser || l.iamUser.id === filterUser
      const matchAsset = !filterAsset || l.assetId === filterAsset
      return matchUser && matchAsset
    })
  }, [logs, filterUser, filterAsset])

  // ── User CRUD ──────────────────────────────────────────────────────────────

  function openNewUser() {
    setEditingUser(null)
    setUserForm({ name: "", email: "" })
    setUserError("")
    setShowUserForm(true)
  }

  function openEditUser(u: IamUser) {
    setEditingUser(u)
    setUserForm({ name: u.name, email: u.email })
    setUserError("")
    setShowUserForm(true)
  }

  async function submitUser() {
    if (!userForm.name.trim() || !userForm.email.trim()) {
      setUserError("Nome e email são obrigatórios")
      return
    }
    setUserLoading(true)
    setUserError("")
    try {
      if (editingUser) {
        const res = await fetch(`/api/risk/iam/users/${editingUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userForm),
        })
        if (!res.ok) { const d = await res.json(); setUserError(d.error); return }
        const updated = await res.json()
        setIamUsers((prev) => prev.map((u) => u.id === updated.id ? { ...u, ...updated } : u))
      } else {
        const res = await fetch("/api/risk/iam/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userForm),
        })
        if (!res.ok) { const d = await res.json(); setUserError(d.error); return }
        const created = await res.json()
        setIamUsers((prev) => [...prev, { ...created, _count: { accesses: 0 } }])
      }
      setShowUserForm(false)
    } finally {
      setUserLoading(false)
    }
  }

  async function deleteUser(u: IamUser) {
    if (!confirm(`Eliminar utilizador "${u.name}"? Todos os acessos associados serão removidos.`)) return
    const res = await fetch(`/api/risk/iam/users/${u.id}`, { method: "DELETE" })
    if (res.ok) {
      setIamUsers((prev) => prev.filter((x) => x.id !== u.id))
      setAccesses((prev) => prev.filter((a) => a.iamUserId !== u.id))
    }
  }

  // ── Access CRUD ────────────────────────────────────────────────────────────

  function openNewAccess(prefillUserId?: string) {
    setEditingAccess(null)
    setAccessForm({
      iamUserId: prefillUserId ?? "",
      assetId: "",
      profile: "NORMAL",
      hasMfa: false,
      riskLevel: "LOW",
      observations: "",
    })
    setAccessError("")
    setShowAccessForm(true)
  }

  function openEditAccess(a: AssetAccess) {
    setEditingAccess(a)
    setAccessForm({
      iamUserId: a.iamUserId,
      assetId: a.assetId,
      profile: a.profile,
      hasMfa: a.hasMfa,
      riskLevel: a.riskLevel,
      observations: a.observations ?? "",
    })
    setAccessError("")
    setShowAccessForm(true)
  }

  async function submitAccess() {
    if (!accessForm.iamUserId || !accessForm.assetId) {
      setAccessError("Utilizador e ativo são obrigatórios")
      return
    }
    setAccessLoading(true)
    setAccessError("")
    try {
      if (editingAccess) {
        const res = await fetch(`/api/risk/iam/accesses/${editingAccess.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(accessForm),
        })
        if (!res.ok) { const d = await res.json(); setAccessError(d.error); return }
        const updated = await res.json()
        setAccesses((prev) => prev.map((a) => a.id === updated.id ? updated : a))
      } else {
        const res = await fetch("/api/risk/iam/accesses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(accessForm),
        })
        if (!res.ok) { const d = await res.json(); setAccessError(d.error); return }
        const created = await res.json()
        setAccesses((prev) => [created, ...prev])
        setIamUsers((prev) =>
          prev.map((u) =>
            u.id === created.iamUserId
              ? { ...u, _count: { accesses: u._count.accesses + 1 } }
              : u
          )
        )
      }
      // Reload logs
      const logsRes = await fetch("/api/risk/iam/logs")
      if (logsRes.ok) setLogs(await logsRes.json())
      setShowAccessForm(false)
    } finally {
      setAccessLoading(false)
    }
  }

  async function revokeAccess(a: AssetAccess) {
    if (!confirm(`Revogar acesso de "${a.iamUser.name}" ao ativo "${a.asset.name}"?`)) return
    const res = await fetch(`/api/risk/iam/accesses/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: false }),
    })
    if (res.ok) {
      const updated = await res.json()
      setAccesses((prev) => prev.map((x) => x.id === updated.id ? updated : x))
      setIamUsers((prev) =>
        prev.map((u) =>
          u.id === a.iamUserId
            ? { ...u, _count: { accesses: Math.max(0, u._count.accesses - 1) } }
            : u
        )
      )
      const logsRes = await fetch("/api/risk/iam/logs")
      if (logsRes.ok) setLogs(await logsRes.json())
    }
  }

  async function deleteAccess(a: AssetAccess) {
    if (!confirm(`Eliminar permanentemente o acesso de "${a.iamUser.name}" ao ativo "${a.asset.name}"?`)) return
    const res = await fetch(`/api/risk/iam/accesses/${a.id}`, { method: "DELETE" })
    if (res.ok) {
      setAccesses((prev) => prev.filter((x) => x.id !== a.id))
      if (a.isActive) {
        setIamUsers((prev) =>
          prev.map((u) =>
            u.id === a.iamUserId
              ? { ...u, _count: { accesses: Math.max(0, u._count.accesses - 1) } }
              : u
          )
        )
      }
      const logsRes = await fetch("/api/risk/iam/logs")
      if (logsRes.ok) setLogs(await logsRes.json())
    }
  }

  // ── Export / Import ────────────────────────────────────────────────────────

  async function exportExcel() {
    const res = await fetch("/api/risk/iam/export")
    if (!res.ok) return
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "Gestao_Acessos.xlsx"
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    setImportResult(null)
    const form = new FormData()
    form.append("file", file)
    try {
      const res = await fetch("/api/risk/iam/import", { method: "POST", body: form })
      const result = await res.json()
      setImportResult(result)
      // Reload data
      const [usersRes, accessesRes, logsRes] = await Promise.all([
        fetch("/api/risk/iam/users"),
        fetch("/api/risk/iam/accesses"),
        fetch("/api/risk/iam/logs"),
      ])
      if (usersRes.ok) setIamUsers(await usersRes.json())
      if (accessesRes.ok) setAccesses(await accessesRes.json())
      if (logsRes.ok) setLogs(await logsRes.json())
    } finally {
      setImporting(false)
      if (importRef.current) importRef.current.value = ""
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Gestão de Acessos (IAM)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registo de utilizadores e controlo de acessos a ativos
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <>
              <button
                onClick={exportExcel}
                className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
              >
                <Download className="w-4 h-4" /> Exportar
              </button>
              <label className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer">
                <Upload className="w-4 h-4" />
                {importing ? "A importar…" : "Importar"}
                <input
                  ref={importRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handleImport}
                  disabled={importing}
                />
              </label>
            </>
          )}
        </div>
      </div>

      {/* Import result */}
      {importResult && (
        <div className={`rounded-lg p-4 text-sm ${importResult.errors.length ? "bg-amber-50 border border-amber-200" : "bg-emerald-50 border border-emerald-200"}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium">
                Importação concluída: {importResult.created} criados, {importResult.updated} atualizados
              </p>
              {importResult.errors.length > 0 && (
                <ul className="mt-2 space-y-1 text-amber-700">
                  {importResult.errors.map((e, i) => <li key={i}>• {e}</li>)}
                </ul>
              )}
            </div>
            <button onClick={() => setImportResult(null)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center bg-slate-50 rounded-lg p-3 border border-slate-200">
        <Filter className="w-4 h-4 text-slate-400" />
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500 font-medium">Utilizador:</label>
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="text-sm border border-slate-200 rounded-md px-2 py-1.5 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Todos</option>
            {iamUsers.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500 font-medium">Ativo:</label>
          <select
            value={filterAsset}
            onChange={(e) => setFilterAsset(e.target.value)}
            className="text-sm border border-slate-200 rounded-md px-2 py-1.5 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Todos</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>{a.name}{a.code ? ` (${a.code})` : ""}</option>
            ))}
          </select>
        </div>
        {(filterUser || filterAsset) && (
          <button
            onClick={() => { setFilterUser(""); setFilterAsset("") }}
            className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
          >
            <X className="w-3 h-3" /> Limpar filtros
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-1">
          {(["users", "accesses", "logs"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === t
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {t === "users" && `Utilizadores (${iamUsers.length})`}
              {t === "accesses" && `Acessos (${filteredAccesses.length})`}
              {t === "logs" && `Log de Alterações (${filteredLogs.length})`}
            </button>
          ))}
        </nav>
      </div>

      {/* ── TAB: Users ─────────────────────────────────────────────────────── */}
      {tab === "users" && (
        <div className="space-y-4">
          {canEdit && (
            <button
              onClick={openNewUser}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" /> Novo Utilizador
            </button>
          )}

          {iamUsers.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Nenhum utilizador registado.</p>
            </div>
          ) : (
            <div className="overflow-hidden border border-slate-200 rounded-xl">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Nome</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Acessos Ativos</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    {canEdit && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {iamUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{u.name}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        <button
                          onClick={() => { setFilterUser(u.id); setTab("accesses") }}
                          className="flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          {u._count.accesses} ativo{u._count.accesses !== 1 ? "s" : ""}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <Badge
                          label={u.isActive ? "Ativo" : "Inativo"}
                          className={u.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}
                        />
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => { openNewAccess(u.id); setTab("accesses") }}
                              title="Atribuir acesso"
                              className="p-1.5 rounded hover:bg-blue-50 text-blue-500"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => openEditUser(u)}
                              title="Editar"
                              className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteUser(u)}
                              title="Eliminar"
                              className="p-1.5 rounded hover:bg-red-50 text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB: Accesses ──────────────────────────────────────────────────── */}
      {tab === "accesses" && (
        <div className="space-y-4">
          {canEdit && (
            <button
              onClick={() => openNewAccess()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" /> Atribuir Acesso
            </button>
          )}

          {filteredAccesses.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Shield className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Nenhum acesso encontrado.</p>
            </div>
          ) : (
            <div className="overflow-hidden border border-slate-200 rounded-xl">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Utilizador</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Ativo</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Perfil</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">MFA</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Risco</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Data</th>
                    {canEdit && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredAccesses.map((a) => (
                    <tr key={a.id} className={`hover:bg-slate-50 ${!a.isActive ? "opacity-50" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-slate-900">{a.iamUser.name}</div>
                        <div className="text-xs text-slate-500">{a.iamUser.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-slate-900">{a.asset.name}</div>
                        {a.asset.code && <div className="text-xs text-slate-400">{a.asset.code}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge label={PROFILE_LABEL[a.profile]} className={PROFILE_COLOR[a.profile]} />
                      </td>
                      <td className="px-4 py-3">
                        {a.hasMfa
                          ? <span title="MFA ativo"><ShieldCheck className="w-4 h-4 text-emerald-500" /></span>
                          : <span title="Sem MFA"><ShieldOff className="w-4 h-4 text-slate-300" /></span>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge label={RISK_LABEL[a.riskLevel]} className={RISK_COLOR[a.riskLevel]} />
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          label={a.isActive ? "Ativo" : "Revogado"}
                          className={a.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}
                        />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{fmtDate(a.grantedAt)}</td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEditAccess(a)}
                              title="Editar"
                              className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {a.isActive && (
                              <button
                                onClick={() => revokeAccess(a)}
                                title="Revogar acesso"
                                className="p-1.5 rounded hover:bg-amber-50 text-amber-500"
                              >
                                <EyeOff className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => deleteAccess(a)}
                              title="Eliminar"
                              className="p-1.5 rounded hover:bg-red-50 text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB: Logs ──────────────────────────────────────────────────────── */}
      {tab === "logs" && (
        <div className="space-y-4">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <History className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>Nenhum registo encontrado.</p>
            </div>
          ) : (
            <div className="overflow-hidden border border-slate-200 rounded-xl">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Data / Hora</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Ação</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Utilizador</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Ativo (ID)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Perfil</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Risco</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Realizado por</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(l.performedAt)}</td>
                      <td className="px-4 py-3">
                        <Badge
                          label={l.action === "GRANT" ? "Atribuição" : "Suspensão"}
                          className={l.action === "GRANT" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-slate-900">{l.iamUser.name}</div>
                        <div className="text-xs text-slate-500">{l.iamUser.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-500">
                        {assets.find((a) => a.id === l.assetId)?.name ?? l.assetId}
                      </td>
                      <td className="px-4 py-3">
                        {l.profile && <Badge label={PROFILE_LABEL[l.profile]} className={PROFILE_COLOR[l.profile]} />}
                      </td>
                      <td className="px-4 py-3">
                        {l.riskLevel && <Badge label={RISK_LABEL[l.riskLevel]} className={RISK_COLOR[l.riskLevel]} />}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-slate-700">{l.performedBy.name ?? l.performedBy.email}</div>
                        <div className="text-xs text-slate-400">{l.performedBy.email}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Modal: User Form ──────────────────────────────────────────────── */}
      {showUserForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingUser ? "Editar Utilizador" : "Novo Utilizador"}
              </h2>
              <button onClick={() => setShowUserForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {userError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                {userError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={userForm.name}
                  onChange={(e) => setUserForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Nome completo"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="email@exemplo.com"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowUserForm(false)}
                className="px-4 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={submitUser}
                disabled={userLoading}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
              >
                {userLoading ? "A guardar…" : <><Check className="w-4 h-4" /> Guardar</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Access Form ────────────────────────────────────────────── */}
      {showAccessForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingAccess ? "Editar Acesso" : "Atribuir Acesso"}
              </h2>
              <button onClick={() => setShowAccessForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {accessError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                {accessError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Utilizador *</label>
                <select
                  value={accessForm.iamUserId}
                  onChange={(e) => setAccessForm((f) => ({ ...f, iamUserId: e.target.value }))}
                  disabled={!!editingAccess}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                >
                  <option value="">Selecionar utilizador…</option>
                  {iamUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} — {u.email}</option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Ativo *</label>
                <select
                  value={accessForm.assetId}
                  onChange={(e) => setAccessForm((f) => ({ ...f, assetId: e.target.value }))}
                  disabled={!!editingAccess}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                >
                  <option value="">Selecionar ativo…</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}{a.code ? ` (${a.code})` : ""} — {ASSET_TYPE_LABEL[a.type] ?? a.type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Perfil *</label>
                <select
                  value={accessForm.profile}
                  onChange={(e) => setAccessForm((f) => ({ ...f, profile: e.target.value as AccessProfile }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {(["LIMITED", "NORMAL", "MANAGER", "ADMIN"] as AccessProfile[]).map((p) => (
                    <option key={p} value={p}>{PROFILE_LABEL[p]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nível de Risco *</label>
                <select
                  value={accessForm.riskLevel}
                  onChange={(e) => setAccessForm((f) => ({ ...f, riskLevel: e.target.value as RiskLevel }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {(["VERY_LOW", "LOW", "MEDIUM", "HIGH", "CRITICAL"] as RiskLevel[]).map((r) => (
                    <option key={r} value={r}>{RISK_LABEL[r]}</option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 flex items-center gap-3 py-1">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accessForm.hasMfa}
                    onChange={(e) => setAccessForm((f) => ({ ...f, hasMfa: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-200 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
                </label>
                <span className="text-sm text-slate-700 flex items-center gap-1.5">
                  {accessForm.hasMfa
                    ? <><ShieldCheck className="w-4 h-4 text-emerald-500" /> MFA ativo</>
                    : <><ShieldOff className="w-4 h-4 text-slate-400" /> Sem MFA</>}
                </span>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
                <textarea
                  value={accessForm.observations}
                  onChange={(e) => setAccessForm((f) => ({ ...f, observations: e.target.value }))}
                  placeholder="Notas adicionais sobre este acesso…"
                  rows={3}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAccessForm(false)}
                className="px-4 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={submitAccess}
                disabled={accessLoading}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
              >
                {accessLoading ? "A guardar…" : <><Check className="w-4 h-4" /> Guardar</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
