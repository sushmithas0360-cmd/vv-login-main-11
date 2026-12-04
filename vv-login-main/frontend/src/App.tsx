import { useEffect, useState, type FormEvent, type ReactElement } from "react";
import type {
  ApiResponse,
  LoginBody,
  PublicUser,
  SignupBody,
  UpdateProfileBody,
} from "../../shared/types";

type FormMode = "login" | "signup";

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

async function sendApi(
  path: string,
  data: LoginBody | SignupBody | UpdateProfileBody,
  method: "POST" | "PUT" = "POST"
): Promise<{ ok: boolean; result: ApiResponse }> {
  const response = await fetch(`${apiBaseUrl}/api/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = (await response.json()) as ApiResponse;
  return { ok: response.ok, result };
}

function LoginSignup(): ReactElement {
  const [mode, setMode] = useState<FormMode>("login");
  const [message, setMessage] = useState<{ text: string; success: boolean } | null>(null);

  function changeMode(nextMode: FormMode): void {
    setMode(nextMode);
    setMessage(null);
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const data: SignupBody = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      dept: String(formData.get("dept") ?? ""),
      password: String(formData.get("password") ?? ""),
    };

    try {
      const { ok, result } = await sendApi("signup", data);
      setMessage({ text: result.message, success: ok });
      if (ok) {
        form.reset();
        window.setTimeout(() => {
          setMode("login");
          setMessage({ text: "Account created. Please login.", success: true });
        }, 1500);
      }
    } catch {
      setMessage({ text: "Cannot reach the server. Is it running?", success: false });
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const data: LoginBody = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };

    try {
      const { ok, result } = await sendApi("login", data);
      setMessage({ text: result.message, success: ok });
      if (ok && result.user) {
        localStorage.setItem("vvUser", JSON.stringify(result.user));
        window.setTimeout(() => window.location.assign("/dashboard.html"), 800);
      }
    } catch {
      setMessage({ text: "Cannot reach the server. Is it running?", success: false });
    }
  }

  return (
    <main className="card">
      <h1>VV Login</h1>
      <div className="tabs" role="tablist" aria-label="Account access">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={`tab${mode === "login" ? " active" : ""}`}
          onClick={() => changeMode("login")}
        >
          Login
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`tab${mode === "signup" ? " active" : ""}`}
          onClick={() => changeMode("signup")}
        >
          Sign Up
        </button>
      </div>

      {mode === "login" ? (
        <form onSubmit={handleLogin}>
          <label htmlFor="loginEmail">Email</label>
          <input id="loginEmail" name="email" type="email" placeholder="you@example.com" required />

          <label htmlFor="loginPassword">Password</label>
          <input id="loginPassword" name="password" type="password" placeholder="Your password" required />

          <button type="submit" className="btn">Login</button>
        </form>
      ) : (
        <form onSubmit={handleSignup}>
          <label htmlFor="signupName">Full Name</label>
          <input id="signupName" name="name" type="text" placeholder="Your name" required />

          <label htmlFor="signupEmail">Email</label>
          <input id="signupEmail" name="email" type="email" placeholder="you@example.com" required />

          <label htmlFor="signupDept">Dept</label>
          <input id="signupDept" name="dept" type="text" placeholder="e.g. CSE" required />

          <label htmlFor="signupPassword">Password</label>
          <input
            id="signupPassword"
            name="password"
            type="password"
            placeholder="At least 6 characters"
            minLength={6}
            required
          />

          <button type="submit" className="btn">Create Account</button>
        </form>
      )}

      <p id="message" aria-live="polite" className={message ? (message.success ? "success" : "error") : ""}>
        {message?.text ?? ""}
      </p>
    </main>
  );
}

function readSavedUser(): PublicUser | null {
  const saved = localStorage.getItem("vvUser");
  if (!saved) return null;

  try {
    const user: unknown = JSON.parse(saved);
    if (
      typeof user === "object" &&
      user !== null &&
      "id" in user &&
      "name" in user &&
      "email" in user &&
      typeof user.id === "string" &&
      typeof user.name === "string" &&
      typeof user.email === "string"
    ) {
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        dept: "dept" in user && typeof user.dept === "string" ? user.dept : "",
        usn: "usn" in user && typeof user.usn === "string" ? user.usn : undefined,
      };
    }
  } catch {
    localStorage.removeItem("vvUser");
  }

  return null;
}

function Dashboard(): ReactElement | null {
  const [user, setUser] = useState(readSavedUser);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; success: boolean } | null>(null);

  useEffect(() => {
    if (!user) window.location.replace("/");
  }, [user]);

  if (!user) return null;
  const currentUser = user;

  function logout(): void {
    localStorage.removeItem("vvUser");
    window.location.assign("/");
  }

  function openProfileEditor(): void {
    setProfileMenuOpen(false);
    setMessage(null);
    setEditing(true);
  }

  async function handleProfileUpdate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const newPassword = String(formData.get("newPassword") ?? "");
    const data: UpdateProfileBody = {
      id: currentUser.id,
      currentPassword: String(formData.get("currentPassword") ?? ""),
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      dept: String(formData.get("dept") ?? ""),
      usn: String(formData.get("usn") ?? ""),
      ...(newPassword ? { newPassword } : {}),
    };

    setSaving(true);
    setMessage(null);
    try {
      const { ok, result } = await sendApi("profile", data, "PUT");
      if (!ok || !result.user) {
        setMessage({ text: result.message, success: false });
        return;
      }

      setUser(result.user);
      localStorage.setItem("vvUser", JSON.stringify(result.user));
      setEditing(false);
      setMessage({ text: result.message, success: true });
    } catch {
      setMessage({ text: "Cannot reach the server. Is it running?", success: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <main className="card">
        <header className="dashboard-header">
          <h1>Dashboard</h1>
          <div className="profile-area">
            <button
              type="button"
              className="profile-trigger"
              aria-label="Open profile menu"
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((open) => !open)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
              </svg>
            </button>
            {profileMenuOpen && (
              <div className="profile-menu" role="menu">
                <button type="button" role="menuitem" onClick={openProfileEditor}>
                  Edit profile
                </button>
                <button type="button" role="menuitem" onClick={logout}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
        <p className="welcome">Hello, <strong>{user.name}</strong> 👋</p>
        <p>You are logged in as <span>{user.email}</span></p>
        <p>Dept: <strong>{user.dept || "Not set"}</strong></p>
        {user.usn && <p>USN: <strong>{user.usn}</strong></p>}
        {message && (
          <p aria-live="polite" className={message.success ? "success" : "error"}>
            {message.text}
          </p>
        )}
      </main>

      {editing && (
        <div className="dialog-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setEditing(false);
        }}>
          <section
            className="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editProfileTitle"
            onKeyDown={(event) => {
              if (event.key === "Escape") setEditing(false);
            }}
          >
            <div className="dialog-header">
              <h2 id="editProfileTitle">Edit profile</h2>
              <button
                type="button"
                className="dialog-close"
                aria-label="Close edit profile"
                onClick={() => setEditing(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleProfileUpdate}>
              <label htmlFor="profileName">Full Name</label>
              <input id="profileName" name="name" type="text" defaultValue={user.name} required />

              <label htmlFor="profileEmail">Email</label>
              <input id="profileEmail" name="email" type="email" defaultValue={user.email} required />

              <label htmlFor="profileDept">Department</label>
              <input id="profileDept" name="dept" type="text" defaultValue={user.dept} required />

              <label htmlFor="profileUsn">USN (optional)</label>
              <input id="profileUsn" name="usn" type="text" defaultValue={user.usn ?? ""} />

              <label htmlFor="currentPassword">Current password</label>
              <input
                id="currentPassword"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
              />

              <label htmlFor="newPassword">New password (optional)</label>
              <input
                id="newPassword"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={6}
                placeholder="Leave blank to keep current"
              />

              {message && !message.success && (
                <p className="error" aria-live="polite">{message.text}</p>
              )}
              <button type="submit" className="btn" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export default function App(): ReactElement {
  return window.location.pathname.endsWith("/dashboard.html") ? <Dashboard /> : <LoginSignup />;
}
