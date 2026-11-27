"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import {
  Shield, LayoutDashboard, Package, AlertTriangle,
  CheckSquare, Users, Settings, LogOut, ChevronRight, Building2,
  Truck, FileText, ShieldAlert, BookOpen,
} from "lucide-react"
import { cn } from "@/lib/utils"

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Governance",
    icon: Building2,
    children: [
      { name: "Objetivos Estratégicos", href: "/dashboard/governance/objectives" },
      { name: "Objetivos de Cibersegurança", href: "/dashboard/governance/cyber-objectives" },
      { name: "Inventário de Ativos", href: "/dashboard/governance/assets" },
    ],
  },
  {
    name: "Risco",
    icon: AlertTriangle,
    children: [
      { name: "Matriz de Risco", href: "/dashboard/risk/matrix" },
      { name: "Avaliações de Risco", href: "/dashboard/risk/assessments" },
      { name: "Registo de Risco", href: "/dashboard/risk/register" },
      { name: "Gestão de Acessos", href: "/dashboard/risk/iam" },
      { name: "Fornecedores", href: "/dashboard/risk/suppliers" },
      { name: "Questionários", href: "/dashboard/risk/questionnaires" },
    ],
  },
  {
    name: "Compliance",
    icon: CheckSquare,
    children: [
      { name: "Frameworks", href: "/dashboard/compliance/frameworks" },
      { name: "Controlos Org.", href: "/dashboard/compliance/controls" },
      { name: "Mapeamento", href: "/dashboard/compliance/mappings" },
      { name: "Avaliações", href: "/dashboard/compliance/assessments" },
    ],
  },
  {
    name: "Utilizadores",
    href: "/dashboard/users",
    icon: Users,
  },
  {
    name: "Definições",
    icon: Settings,
    children: [
      { name: "Informações", href: "/dashboard/settings", exact: true },
      { name: "Frameworks & Requisitos", href: "/dashboard/settings/frameworks", icon: BookOpen },
      { name: "Ameaças", href: "/dashboard/settings/threats", icon: AlertTriangle },
      { name: "Vulnerabilidades", href: "/dashboard/settings/vulnerabilities", icon: ShieldAlert },
    ],
  },
]

interface SidebarProps {
  orgName?: string
  userName?: string
  userRole?: string
}

export function Sidebar({ orgName, userName, userRole }: SidebarProps) {
  const pathname = usePathname()

  return (
    <div className="flex flex-col h-full w-64 bg-slate-900 text-white border-r border-slate-800">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-bold text-sm text-white">GRC Cyber</p>
          <p className="text-xs text-slate-400 truncate max-w-[140px]">{orgName ?? "—"}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {navigation.map((item) => {
          if (item.children) {
            const isGroupActive = item.children.some((c) => pathname.startsWith(c.href))
            return (
              <NavGroup key={item.name} item={item} pathname={pathname} defaultOpen={isGroupActive} />
            )
          }
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href!}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="border-t border-slate-800 p-3 space-y-1">
        <div className="px-3 py-2">
          <p className="text-sm font-medium text-white truncate">{userName ?? "Utilizador"}</p>
          <p className="text-xs text-slate-400">{userRole ?? "Viewer"}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>
    </div>
  )
}

function NavGroup({
  item,
  pathname,
  defaultOpen,
}: {
  item: (typeof navigation)[0]
  pathname: string
  defaultOpen: boolean
}) {
  return (
    <details open={defaultOpen} className="group">
      <summary className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer list-none transition-colors">
        {item.icon && <item.icon className="w-4 h-4 flex-shrink-0" />}
        <span className="flex-1">{item.name}</span>
        <ChevronRight className="w-3 h-3 transition-transform group-open:rotate-90" />
      </summary>
      <div className="ml-4 mt-0.5 space-y-0.5">
        {item.children?.map((child) => {
          const isActive = ('exact' in child && child.exact)
            ? pathname === child.href
            : pathname === child.href || pathname.startsWith(child.href + "/")
          return (
            <Link
              key={child.href}
              href={child.href}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-colors",
                isActive
                  ? "bg-blue-600/20 text-blue-400 font-medium"
                  : "text-slate-500 hover:text-slate-300 hover:bg-slate-800"
              )}
            >
              <span className="w-1 h-1 rounded-full bg-current" />
              {child.name}
            </Link>
          )
        })}
      </div>
    </details>
  )
}
