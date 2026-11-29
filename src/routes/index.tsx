import { createFileRoute } from "@tanstack/react-router";
import { LoginScreen } from "@/components/shiftmate/login-screen";

export const Route = createFileRoute("/")({
  component: LoginScreen,
});

