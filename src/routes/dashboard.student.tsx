import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppFrame, BottomNav, useRoleGuard } from "@/components/shiftmate/chrome";
import { LiveRooms } from "@/components/shiftmate/live-rooms";
import { StudentHome } from "@/components/shiftmate/student-home";
import { requireDemoSession } from "@/lib/shiftmate/session";

export const Route = createFileRoute("/dashboard/student")({
  beforeLoad: () => requireDemoSession(),
  component: StudentPage,
});

function StudentPage() {
  useRoleGuard("student");
  const [tab, setTab] = useState<"schedule" | "rooms">("schedule");
  return (
    <AppFrame nav={<BottomNav tab={tab} onChange={setTab} scheduleLabel="My Schedule" />}>
      {tab === "rooms" ? <LiveRooms /> : <StudentHome />}
    </AppFrame>
  );
}
