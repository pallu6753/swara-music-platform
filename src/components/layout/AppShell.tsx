import { Link, useRouterState } from "@tanstack/react-router";
import {
  Home,
  Search,
  Library,
  Sparkles,
  Film,
  Trophy,
  User,
  Settings,
  Gamepad2,
  GraduationCap,
  Users,
  Sun,
  Moon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "../brand/Logo";
import { MiniPlayer } from "./MiniPlayer";
import { AccountMenu } from "../auth/AccountMenu";
import { useThemeStore } from "@/lib/theme-store";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/create", label: "Create", icon: Sparkles },
  { to: "/reels", label: "Reels", icon: Film },
  { to: "/library", label: "Library", icon: Library },
];

const SECONDARY = [
  { to: "/academy", label: "Academy", icon: GraduationCap },
  { to: "/games", label: "Games", icon: Gamepad2 },
  { to: "/community", label: "Harmony Rooms", icon: Users },
  { to: "/rewards", label: "Rewards", icon: Trophy },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  return (
    <div className="min-h-screen w-full">
      <div className="flex min-h-screen w-full">
        {/* Sidebar — desktop */}
        <aside className="scrollbar-hidden sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-card/90 p-4 backdrop-blur-md lg:flex">
          <div className="mb-4 flex items-center justify-between px-1">
            <Link to="/" className="flex items-center gap-2.5">
              <Logo size={34} showText />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition hover:text-foreground"
            >
              {theme === "light" ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Discover
          </div>
          {NAV.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <item.icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            );
          })}

          <div className="mb-1 mt-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Learn & Jam
          </div>
          {SECONDARY.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-accent/10 text-accent"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <item.icon className="h-[16px] w-[16px]" />
                {item.label}
              </Link>
            );
          })}

          <div className="mt-auto space-y-2.5 pt-2">
            <AccountMenu />
            <div className="rounded-2xl border border-border bg-background p-3">
              <div className="text-xs font-semibold text-accent">Swara Studio</div>
              <div className="mt-0.5 text-sm font-semibold text-foreground">AI Vocal & Chords</div>
              <div className="text-xs text-muted-foreground">Cloud sync active</div>
              <Link
                to="/academy"
                className="mt-2.5 block w-full rounded-full bg-accent py-1.5 text-center text-xs font-semibold text-accent-foreground transition hover:opacity-90"
              >
                Open Academy
              </Link>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex min-h-screen min-w-0 flex-1 flex-col">
          {/* Mobile header */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/85 px-4 py-3 backdrop-blur-md lg:hidden">
            <Link to="/">
              <Logo size={30} showText />
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground"
              >
                {theme === "light" ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </button>
              <AccountMenu compact />
            </div>
          </header>

          <div className="flex-1 pb-40 lg:pb-28">{children}</div>
        </main>
      </div>

      {/* Bottom nav — mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-border bg-card/90 py-2 backdrop-blur-md lg:hidden">
        {NAV.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <MiniPlayer />
    </div>
  );
}
