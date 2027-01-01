import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { useThemeStore } from "@/lib/theme-store";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import {
  Bell,
  Palette,
  Download,
  Shield,
  Globe,
  HelpCircle,
  LogOut,
  ChevronRight,
  Sun,
  Moon,
} from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — Swara" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const preferenceItems = [
    { icon: Bell, title: "Notifications", desc: "Harmony Room invites, releases, streaks" },
    { icon: Globe, title: "Language & region", desc: "English, Kannada, Hindi, Tamil" },
    { icon: Download, title: "Offline cache", desc: "Audio quality, local storage" },
  ];

  const accountItems = [
    { icon: Shield, title: "Privacy & security", desc: "Sessions, profile visibility" },
    { icon: HelpCircle, title: "Help center", desc: "FAQ, studio guides, support" },
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6 lg:py-10">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight lg:text-4xl">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Customize your Swara studio experience and account preferences.
          </p>
        </div>

        <section className="space-y-2">
          <div className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Appearance
          </div>
          <div className="glass-strong rounded-2xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Studio Theme</div>
                  <div className="text-xs text-muted-foreground">
                    {theme === "light"
                      ? "Airy Studio (Light Mode — Default)"
                      : "Studio Night (Dark Mode)"}
                  </div>
                </div>
              </div>

              <div className="inline-flex rounded-full border border-border bg-secondary p-1">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    theme === "light"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Sun className="h-3.5 w-3.5 text-primary" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    theme === "dark"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Moon className="h-3.5 w-3.5 text-accent" />
                  Dark
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <div className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Preferences
          </div>
          <div className="glass-strong overflow-hidden rounded-2xl border border-border">
            {preferenceItems.map((it, i) => (
              <button
                key={it.title}
                onClick={() => toast.info(`${it.title} preferences are synced automatically.`)}
                className={`flex w-full items-center gap-4 p-4 text-left transition hover:bg-secondary/60 ${
                  i > 0 ? "border-t border-border" : ""
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                  <it.icon className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">{it.title}</div>
                  <div className="text-xs text-muted-foreground">{it.desc}</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <div className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Account
          </div>
          <div className="glass-strong overflow-hidden rounded-2xl border border-border">
            {accountItems.map((it, i) => (
              <button
                key={it.title}
                onClick={() => toast.info(`${it.title} is managed through your Swara account.`)}
                className={`flex w-full items-center gap-4 p-4 text-left transition hover:bg-secondary/60 ${
                  i > 0 ? "border-t border-border" : ""
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                  <it.icon className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">{it.title}</div>
                  <div className="text-xs text-muted-foreground">{it.desc}</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}

            {user && (
              <button
                onClick={async () => {
                  await signOut();
                  toast.success("Signed out of Swara");
                  navigate({ to: "/", replace: true });
                }}
                className="flex w-full items-center gap-4 border-t border-border p-4 text-left text-destructive transition hover:bg-destructive/5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10">
                  <LogOut className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">Sign out</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </div>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        <div className="text-center text-xs text-muted-foreground">
          Swara • Where Music Meets Learning, Creativity & Community • v1.0.0
        </div>
      </div>
    </AppShell>
  );
}
