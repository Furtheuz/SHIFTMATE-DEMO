import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ClassManager } from "@/components/shiftmate/class-manager";
import { AppFrame, BottomNav, useRoleGuard } from "@/components/shiftmate/chrome";
import { LiveRooms } from "@/components/shiftmate/live-rooms";
import { requireDemoSession } from "@/lib/shiftmate/session";

export const Route = createFileRoute("/dashboard/lecturer")({
  beforeLoad: () => requireDemoSession(),
  component: LecturerPage,
});

function LecturerPage() {
  useRoleGuard("lecturer");
  const [tab, setTab] = useState<"schedule" | "rooms">("schedule");
  return (
    <AppFrame nav={<BottomNav tab={tab} onChange={setTab} scheduleLabel="My Classes" />}>
      {tab === "rooms" ? <LiveRooms /> : <ClassManager actor="lecturer" />}
    </AppFrame>
  );
}
