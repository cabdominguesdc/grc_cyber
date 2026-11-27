import { redirect } from "next/navigation"
import { auth } from "../../../auth"
import { Sidebar } from "@/components/layout/sidebar"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect("/login")

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        orgName={session.user?.organizationName}
        userName={session.user?.name ?? session.user?.email ?? undefined}
        userRole={session.user?.role}
      />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  )
}
