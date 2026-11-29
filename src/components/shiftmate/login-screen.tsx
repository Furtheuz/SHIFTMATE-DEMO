import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { goToRole } from "@/components/shiftmate/chrome";
import { Logo } from "@/components/shiftmate/logo";
import { inferRole } from "@/lib/shiftmate/logic";
import { useShift } from "@/lib/shiftmate/store";
import type { Role } from "@/lib/shiftmate/types";

const DEMOS: { id: Role; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "komting", label: "Komting" },
  { id: "lecturer", label: "Lecturer" },
  { id: "staff", label: "Staff" },
];

/** Classic script so role buttons work before the app bundle finishes downloading. */
const ENTER_SCRIPT = `(function(){
  if (window.__shiftmateEnter) return;
  window.__shiftmateEnter = true;
  var KEY = "shiftmate-demo-v1";
  var PATHS = {student:"/dashboard/student",komting:"/dashboard/komting",lecturer:"/dashboard/lecturer",staff:"/dashboard/admin"};
  function dest(path){
    var m = location.pathname.match(/^\\/hds-[a-z0-9]+-\\d+-[a-z0-9]+/i);
    return (m ? m[0] : "") + path;
  }
  function infer(id){
    var s = String(id || "").toLowerCase();
    if (/staff|admin|nip|dewi/.test(s)) return "staff";
    if (/komting|ketua|alya/.test(s)) return "komting";
    if (/lecturer|dosen|nidn|budi/.test(s)) return "lecturer";
    return "student";
  }
  function remember(role){
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var state = JSON.parse(raw);
      if (!state || !Array.isArray(state.courses)) return;
      state.role = role;
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }
  function go(role){
    remember(role);
    location.assign(dest(PATHS[role] || PATHS.student));
  }
  document.addEventListener("click", function(e){
    if (window.__shiftmateLive) return;
    var node = e.target && e.target.closest ? e.target.closest("[data-enter-role]") : null;
    if (!node) return;
    e.preventDefault();
    go(node.getAttribute("data-enter-role"));
  }, true);
  document.addEventListener("submit", function(e){
    if (window.__shiftmateLive) return;
    var form = e.target;
    if (!form || !form.getAttribute || form.getAttribute("data-enter-form") == null) return;
    e.preventDefault();
    var id = form.querySelector("#campus-id");
    var pw = form.querySelector("#password");
    var err = form.querySelector("[data-login-error]");
    if (!id || !pw || !String(id.value).trim() || !pw.value) {
      if (err) err.textContent = "Enter your campus ID and password.";
      return;
    }
    if (err) err.textContent = "";
    go(infer(id.value));
  }, true);
})();`;

export function LoginScreen() {
  const { state, setRole } = useShift();
  const navigate = useNavigate();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [pending, setPending] = useState<Role | null>(null);

  useEffect(() => {
    (window as Window & { __shiftmateLive?: boolean }).__shiftmateLive = true;
  }, []);

  useEffect(() => {
    if (!pending || state?.role !== pending) return;
    goToRole(navigate, pending);
    setPending(null);
  }, [pending, state?.role, navigate]);

  function enter(role: Role) {
    setRole(role);
    setPending(role);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-canvas px-6">
      <script dangerouslySetInnerHTML={{ __html: ENTER_SCRIPT }} />
      <div className="flex flex-1 flex-col items-center justify-center py-8">
        <Logo large />
        <form
          data-enter-form=""
          className="mt-8 w-full rounded-3xl bg-ice px-5 py-6 shadow-md"
          onSubmit={(event) => {
            event.preventDefault();
            if (!id.trim() || !password) {
              setError("Enter your campus ID and password.");
              return;
            }
            setError(null);
            enter(inferRole(id));
          }}
        >
          <h1 className="text-center text-3xl font-extrabold text-ink">Log in</h1>
          <label className="mt-5 block text-base font-bold text-ink" htmlFor="campus-id">
            Campus Email / ID Number
          </label>
          <input
            id="campus-id"
            value={id}
            onChange={(event) => setId(event.target.value)}
            autoComplete="username"
            placeholder="Enter NIM / NIDN / NIP or Email"
            className="mt-2 h-12 w-full rounded-xl border-2 border-ocean/40 bg-canvas px-3 text-base outline-none placeholder:text-muted focus:border-ocean"
          />
          <label className="mt-4 block text-base font-bold text-ink" htmlFor="password">
            Password
          </label>
          <div className="relative mt-2">
            <input
              id="password"
              type={show ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Enter password"
              className="h-12 w-full rounded-xl border-2 border-ocean/40 bg-canvas px-3 pr-12 text-base outline-none placeholder:text-muted focus:border-ocean"
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow((value) => !value)}
              className="absolute top-0 right-0 grid h-12 w-12 place-items-center text-muted"
            >
              {show ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
            </button>
          </div>
          <div className="mt-2 text-right">
            <button
              type="button"
              onClick={() => setHint("This demo accepts any password. Use Quick Demo Access to jump into a role.")}
              className="text-sm font-semibold text-ocean"
            >
              Forgot password?
            </button>
          </div>
          <p data-login-error className="mt-2 text-sm font-semibold text-busy">
            {error}
          </p>
          {hint ? <p className="mt-2 text-sm text-ink-soft">{hint}</p> : null}
          <button type="submit" className="mt-4 h-12 w-full rounded-xl bg-ocean text-base font-extrabold tracking-wide text-on-ocean">
            SIGN IN
          </button>
        </form>

        <div className="mt-8 w-full">
          <div className="flex items-center gap-3 text-sm font-medium text-muted">
            <span className="h-px flex-1 bg-line" />
            Quick Demo Access
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {DEMOS.map((demo) => (
              <button
                key={demo.id}
                type="button"
                data-enter-role={demo.id}
                onClick={() => enter(demo.id)}
                className="h-11 rounded-full bg-ice text-xs font-bold text-ink"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="pb-6 text-center text-sm text-muted">© 2026 Shift Mate</p>
    </main>
  );
}
