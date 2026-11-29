import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ClassManager } from "@/components/shiftmate/class-manager";
import { AppFrame, BottomNav, useRoleGuard } from "@/components/shiftmate/chrome";
import { LiveRooms } from "@/components/shiftmate/live-rooms";

export const Route = createFileRoute("/dashboard/lecturer")({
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
