import { Role } from "@prisma/client"

export const ROLE_HIERARCHY: Record<Role, number> = {
  SUPER_ADMIN: 100,
  ORG_ADMIN: 80,
  CISO: 70,
  RISK_ANALYST: 50,
  COMPLIANCE_OFFICER: 50,
  ASSET_OWNER: 40,
  AUDITOR: 30,
  VIEWER: 10,
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Administrador",
  ORG_ADMIN: "Administrador",
  CISO: "CISO",
  RISK_ANALYST: "Analista de Risco",
  COMPLIANCE_OFFICER: "Responsável Compliance",
  ASSET_OWNER: "Dono de Ativo",
  AUDITOR: "Auditor",
  VIEWER: "Visualizador",
}

export type Permission =
  | "governance:read"
  | "governance:write"
  | "governance:delete"
  | "assets:read"
  | "assets:write"
  | "assets:delete"
  | "risk:read"
  | "risk:write"
  | "risk:delete"
  | "compliance:read"
  | "compliance:write"
  | "compliance:delete"
  | "users:read"
  | "users:write"
  | "users:delete"
  | "audit:read"
  | "organizations:manage"

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: [
    "governance:read", "governance:write", "governance:delete",
    "assets:read", "assets:write", "assets:delete",
    "risk:read", "risk:write", "risk:delete",
    "compliance:read", "compliance:write", "compliance:delete",
    "users:read", "users:write", "users:delete",
    "audit:read", "organizations:manage",
  ],
  ORG_ADMIN: [
    "governance:read", "governance:write", "governance:delete",
    "assets:read", "assets:write", "assets:delete",
    "risk:read", "risk:write", "risk:delete",
    "compliance:read", "compliance:write", "compliance:delete",
    "users:read", "users:write",
    "audit:read",
  ],
  CISO: [
    "governance:read", "governance:write",
    "assets:read", "assets:write",
    "risk:read", "risk:write",
    "compliance:read", "compliance:write",
    "users:read",
    "audit:read",
  ],
  RISK_ANALYST: [
    "governance:read",
    "assets:read",
    "risk:read", "risk:write",
    "compliance:read",
    "audit:read",
  ],
  COMPLIANCE_OFFICER: [
    "governance:read",
    "assets:read",
    "risk:read",
    "compliance:read", "compliance:write",
    "audit:read",
  ],
  ASSET_OWNER: [
    "governance:read",
    "assets:read", "assets:write",
    "risk:read",
    "compliance:read",
  ],
  AUDITOR: [
    "governance:read",
    "assets:read",
    "risk:read",
    "compliance:read",
    "audit:read",
  ],
  VIEWER: [
    "governance:read",
    "assets:read",
    "risk:read",
    "compliance:read",
  ],
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}

export function hasMinimumRole(userRole: Role, minimumRole: Role): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[minimumRole]
}

export function canWrite(role: Role, module: "governance" | "assets" | "risk" | "compliance"): boolean {
  return hasPermission(role, `${module}:write` as Permission)
}
