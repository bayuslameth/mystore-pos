import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminDashboardData } from "@/lib/services/dashboard.service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireAdmin();
  const data = await getAdminDashboardData();
  return <AdminDashboard data={data} userName={user.name} />;
}
