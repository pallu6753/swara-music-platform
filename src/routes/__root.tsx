import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { PlayerEngine } from "../components/player/PlayerEngine";
import { AuthProvider } from "../hooks/use-auth";
import { CloudSyncBridge } from "../components/system/CloudSyncBridge";
import { applyThemeToDom, useThemeStore } from "../lib/theme-store";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-strong max-w-md rounded-3xl p-10 text-center">
        <h1 className="text-aurora text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Track not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">This song has left the playlist.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-aurora px-6 py-2.5 text-sm font-semibold text-white glow-primary transition hover:scale-105"
        >
          Back to Swara
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-strong max-w-md rounded-3xl p-10 text-center">
        <h1 className="text-xl font-semibold">Something went off-key</h1>
        <p className="mt-2 text-sm text-muted-foreground">Let's try that again.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-full bg-aurora px-5 py-2 text-sm font-semibold text-white glow-primary"
          >
            Retry
          </button>
          <a href="/" className="glass rounded-full px-5 py-2 text-sm font-semibold">
            Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Swara — AI-Powered Music Streaming, Learning & Community" },
      {
        name: "description",
        content:
          "Swara — Where Music Meets Learning, Creativity & Community. Stream music, train with an AI vocal coach, jam in live Harmony Rooms, and create original tracks.",
      },
      { name: "theme-color", content: "#FAFAFA" },
      { property: "og:title", content: "Swara — AI-Powered Music Streaming, Learning & Community" },
      {
        property: "og:description",
        content:
          "Where Music Meets Learning, Creativity & Community. Stream, learn, jam live, and compose with Swara.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CloudSyncBridge />
        <Outlet />
        <PlayerEngine />
        <Toaster position="top-right" theme={theme} richColors closeButton />
      </AuthProvider>
    </QueryClientProvider>
  );
}
