import { createFileRoute } from "@tanstack/react-router";
import { AdminPanel } from "@/components/shiftmate/admin-panel";
import { AppFrame, useRoleGuard } from "@/components/shiftmate/chrome";

export const Route = createFileRoute("/dashboard/admin")({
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
