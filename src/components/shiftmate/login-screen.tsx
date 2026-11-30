import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { goToRole } from "@/components/shiftmate/chrome";
import { Logo } from "@/components/shiftmate/logo";
import { inferRole } from "@/lib/shiftmate/logic";
import { beginDemoSession } from "@/lib/shiftmate/session";
import { useShift } from "@/lib/shiftmate/store";
import type { Role } from "@/lib/shiftmate/types";

const DEMOS: { id: Role; label: string; detail?: string }[] = [
  { id: "student", label: "Student" },
  { id: "komting", label: "Class Representative", detail: "Student Coordinator" },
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
    if (/komting|ketua|alya|class representative|student coordinator/.test(s)) return "komting";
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
    beginDemoSession();
    setRole(role);
    setPending(role);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col bg-canvas px-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-16">
      <script dangerouslySetInnerHTML={{ __html: ENTER_SCRIPT }} />
      <div className="flex flex-1 flex-col items-center justify-center py-8 lg:mx-auto lg:w-full lg:max-w-xl">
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
          <div className="mt-4 grid grid-cols-2 gap-3">
            {DEMOS.map((demo) => (
              <button
                key={demo.id}
                type="button"
                data-enter-role={demo.id}
                onClick={() => enter(demo.id)}
                className="flex min-h-14 flex-col items-center justify-center rounded-2xl bg-ice px-2 py-2 text-sm font-bold text-ink"
              >
                {demo.label}
                {demo.detail ? <span className="text-xs font-medium text-ink-soft">{demo.detail}</span> : null}
              </button>
            ))}
          </div>
        </div>
      </div>
      <aside className="hidden rounded-3xl bg-ice p-10 lg:col-start-2 lg:row-start-1 lg:block">
        <p className="text-sm font-extrabold uppercase tracking-widest text-ocean">Campus coordination</p>
        <h2 className="mt-4 text-4xl leading-tight font-extrabold tracking-tight text-ink">
          Class changes, coordinated.
        </h2>
        <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink-soft">
          Keep students, lecturers, class representatives, and department staff aligned when schedules or rooms change.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-canvas p-5">
            <p className="text-3xl font-extrabold text-ocean">10</p>
            <p className="mt-1 text-sm font-semibold text-ink-soft">Classrooms on the live board</p>
          </div>
          <div className="rounded-2xl bg-canvas p-5">
            <p className="text-3xl font-extrabold text-ocean">4</p>
            <p className="mt-1 text-sm font-semibold text-ink-soft">Demo roles to explore</p>
          </div>
        </div>
        <p className="mt-6 border-l-4 border-ocean pl-4 text-base font-semibold leading-relaxed text-ink">
          Choose a role to preview schedule updates, room availability, and priority alerts.
        </p>
      </aside>
      <p className="pb-6 text-center text-sm text-muted lg:col-span-2">© 2026 Shift Mate</p>
    </main>
  );
}
