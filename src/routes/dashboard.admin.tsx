import { createFileRoute } from "@tanstack/react-router";
import { AdminPanel } from "@/components/shiftmate/admin-panel";
import { AppFrame, useRoleGuard } from "@/components/shiftmate/chrome";
import { requireDemoSession } from "@/lib/shiftmate/session";

export const Route = createFileRoute("/dashboard/admin")({
  beforeLoad: () => requireDemoSession(),
  component: AdminPage,
});

function AdminPage() {
  useRoleGuard("staff");
  return (
    <AppFrame>
      <AdminPanel />
    </AppFrame>
  );
}
