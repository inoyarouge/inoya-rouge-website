import AdminGate from '@/components/admin/AdminGate'

export default function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminGate>{children}</AdminGate>
}
