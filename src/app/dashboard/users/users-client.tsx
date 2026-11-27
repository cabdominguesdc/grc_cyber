"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Power, Users2, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ROLE_LABELS, hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

const ALL_ROLES: Role[] = ["SUPER_ADMIN","ORG_ADMIN","CISO","RISK_ANALYST","COMPLIANCE_OFFICER","ASSET_OWNER","AUDITOR","VIEWER"]

type Member = {
  id: string
  role: Role
  isActive: boolean
  createdAt: Date | string
  user: { id: string; name: string | null; email: string; isActive: boolean }
}

type Org = {
  id: string; name: string; nif: string | null; sector: string | null; address: string | null
  isActive: boolean; createdAt: Date | string; _count: { users: number }
}

interface Props {
  members: Member[]
  organizations: Org[]
  currentOrgId: string
  role: Role
}

const EMPTY_USER = { name: "", email: "", password: "", role: "VIEWER" as Role }
const EMPTY_ORG  = { name: "", nif: "", sector: "", address: "" }

export function UsersClient({ members, organizations, currentOrgId, role }: Props) {
  const router = useRouter()
  const canManageUsers = hasMinimumRole(role, "ORG_ADMIN")
  const canManageOrgs  = hasMinimumRole(role, "SUPER_ADMIN")
  const [tab, setTab] = useState<"users" | "orgs">("users")

  // User dialog
  const [userDialog, setUserDialog] = useState(false)
  const [editingMember, setEditingMember] = useState<Member | null>(null)
  const [userForm, setUserForm] = useState(EMPTY_USER)
  const [userLoading, setUserLoading] = useState(false)

  // Org dialog
  const [orgDialog, setOrgDialog] = useState(false)
  const [editingOrg, setEditingOrg] = useState<Org | null>(null)
  const [orgForm, setOrgForm] = useState(EMPTY_ORG)
  const [orgLoading, setOrgLoading] = useState(false)

  function openNewUser() { setUserForm(EMPTY_USER); setEditingMember(null); setUserDialog(true) }
  function openEditUser(m: Member) {
    setUserForm({ name: m.user.name ?? "", email: m.user.email, password: "", role: m.role })
    setEditingMember(m); setUserDialog(true)
  }

  async function saveUser() {
    setUserLoading(true)
    if (editingMember) {
      await fetch(`/api/users/${editingMember.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: userForm.name, role: userForm.role, isActive: editingMember.isActive, ...(userForm.password ? { password: userForm.password } : {}) }),
      })
    } else {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      })
    }
    setUserLoading(false); setUserDialog(false); router.refresh()
  }

  async function toggleUser(m: Member) {
    await fetch(`/api/users/${m.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: m.user.name, role: m.role, isActive: !m.isActive }),
    })
    router.refresh()
  }

  function openNewOrg() { setOrgForm(EMPTY_ORG); setEditingOrg(null); setOrgDialog(true) }
  function openEditOrg(o: Org) { setOrgForm({ name: o.name, nif: o.nif ?? "", sector: o.sector ?? "", address: o.address ?? "" }); setEditingOrg(o); setOrgDialog(true) }

  async function saveOrg() {
    setOrgLoading(true)
    if (editingOrg) {
      await fetch(`/api/organizations/${editingOrg.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...orgForm, isActive: editingOrg.isActive }),
      })
    } else {
      await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orgForm),
      })
    }
    setOrgLoading(false); setOrgDialog(false); router.refresh()
  }

  async function toggleOrg(o: Org) {
    await fetch(`/api/organizations/${o.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: o.name, nif: o.nif, sector: o.sector, address: o.address, isActive: !o.isActive }),
    })
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Utilizadores</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Gestão de utilizadores{canManageOrgs ? " e entidades" : ""}
          </p>
        </div>
        {tab === "users" && canManageUsers && (
          <Button size="sm" onClick={openNewUser} className="gap-1.5">
            <Plus className="w-4 h-4" /> Novo Utilizador
          </Button>
        )}
        {tab === "orgs" && canManageOrgs && (
          <Button size="sm" onClick={openNewOrg} className="gap-1.5">
            <Plus className="w-4 h-4" /> Nova Entidade
          </Button>
        )}
      </div>

      {/* Tabs */}
      {canManageOrgs && (
        <div className="flex gap-2">
          {(["users","orgs"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {t === "users" ? <><Users2 className="w-4 h-4" /> Utilizadores</> : <><Building2 className="w-4 h-4" /> Entidades</>}
            </button>
          ))}
        </div>
      )}

      {/* Users table */}
      {tab === "users" && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Utilizador</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Email</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Perfil</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Membro desde</th>
                  {canManageUsers && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id} className={`border-b hover:bg-slate-50/50 ${!m.isActive ? "opacity-60" : ""}`}>
                    <td className="px-4 py-3 font-medium">{m.user.name ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.user.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant="info" className="text-xs">{ROLE_LABELS[m.role]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={m.isActive ? "success" : "secondary"}>
                        {m.isActive ? "Ativo" : "Suspenso"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(m.createdAt).toLocaleDateString("pt-PT")}
                    </td>
                    {canManageUsers && (
                      <td className="px-4 py-3">
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" onClick={() => openEditUser(m)} title="Editar">
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => toggleUser(m)} title={m.isActive ? "Suspender" : "Ativar"}>
                            <Power className={`w-3.5 h-3.5 ${m.isActive ? "text-green-600" : "text-slate-400"}`} />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">Nenhum utilizador.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Orgs table */}
      {tab === "orgs" && canManageOrgs && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Entidade</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">NIF</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Setor</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Utilizadores</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {organizations.map((o) => (
                  <tr key={o.id} className={`border-b hover:bg-slate-50/50 ${!o.isActive ? "opacity-60" : ""} ${o.id === currentOrgId ? "bg-blue-50/30" : ""}`}>
                    <td className="px-4 py-3 font-medium">
                      {o.name}
                      {o.id === currentOrgId && <span className="ml-2 text-xs text-blue-600">(atual)</span>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{o.nif ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.sector ?? "—"}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{o._count.users}</td>
                    <td className="px-4 py-3">
                      <Badge variant={o.isActive ? "success" : "secondary"}>{o.isActive ? "Ativa" : "Suspensa"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="icon" onClick={() => openEditOrg(o)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => toggleOrg(o)} title={o.isActive ? "Suspender" : "Ativar"}>
                          <Power className={`w-3.5 h-3.5 ${o.isActive ? "text-green-600" : "text-slate-400"}`} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* User dialog */}
      <Dialog open={userDialog} onOpenChange={setUserDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingMember ? "Editar Utilizador" : "Novo Utilizador"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome</Label>
              <Input placeholder="Nome completo" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Email *</Label>
              <Input type="email" placeholder="utilizador@empresa.pt" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} disabled={!!editingMember} />
            </div>
            <div className="space-y-1.5">
              <Label>{editingMember ? "Nova Password (deixar vazio para manter)" : "Password *"}</Label>
              <Input type="password" placeholder="Mínimo 6 caracteres" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Perfil</Label>
              <Select value={userForm.role} onValueChange={(v) => setUserForm({ ...userForm, role: v as Role })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_ROLES.map((r) => (
                    <SelectItem key={r} value={r} disabled={r === "SUPER_ADMIN" && !hasMinimumRole(role, "SUPER_ADMIN")}>
                      {ROLE_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserDialog(false)}>Cancelar</Button>
            <Button onClick={saveUser} disabled={userLoading || !userForm.email || (!editingMember && !userForm.password)}>
              {userLoading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Org dialog */}
      <Dialog open={orgDialog} onOpenChange={setOrgDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingOrg ? "Editar Entidade" : "Nova Entidade"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="Nome da organização" value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>NIF</Label>
                <Input placeholder="123456789" value={orgForm.nif} onChange={(e) => setOrgForm({ ...orgForm, nif: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Setor</Label>
                <Input placeholder="Tecnologia, Saúde..." value={orgForm.sector} onChange={(e) => setOrgForm({ ...orgForm, sector: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Morada</Label>
              <Input placeholder="Rua, cidade, país" value={orgForm.address} onChange={(e) => setOrgForm({ ...orgForm, address: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrgDialog(false)}>Cancelar</Button>
            <Button onClick={saveOrg} disabled={orgLoading || !orgForm.name}>
              {orgLoading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
