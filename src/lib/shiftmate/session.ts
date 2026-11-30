import { redirect } from "@tanstack/react-router";

let demoSessionActive = false;

export function beginDemoSession() {
  demoSessionActive = true;
}

export function requireDemoSession() {
  if (!demoSessionActive) {
    throw redirect({ to: "/" });
  }
}
