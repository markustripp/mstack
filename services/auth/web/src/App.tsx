import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Mail, Moon, ShieldCheck, Sun } from "lucide-react";

import { getAuthUiConfig, requestMagicLink, signInWithSocial, submitConsent } from "@/api/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mstack-auth-theme", next ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      className="fixed top-4 right-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted hover:text-foreground"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function MicrosoftMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 21 21" className="h-4 w-4 shrink-0">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

function SignInView({ brand, providers }: { brand: string; providers: string[] }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [validationError, setValidationError] = useState("");

  const hasMicrosoft = providers.includes("microsoft");
  const hasMagicLink = providers.includes("magic-link");

  function callbackUrl() {
    const search = window.location.search;
    return search.includes("client_id=") ? `/api/auth/oauth2/authorize${search}` : "/";
  }

  const mutation = useMutation({
    mutationFn: (addr: string) => requestMagicLink(addr, callbackUrl()),
    onSuccess: (_data, addr) => {
      setSentTo(addr);
    },
  });

  const ssoMutation = useMutation({
    mutationFn: () => signInWithSocial("microsoft", callbackUrl()),
    onSuccess: (redirectUrl) => {
      window.location.assign(redirectUrl);
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    setValidationError("");
    mutation.mutate(trimmed);
  }

  const errorMessage =
    validationError ||
    (ssoMutation.error instanceof Error ? ssoMutation.error.message : "") ||
    (mutation.error instanceof Error ? mutation.error.message : "");

  const subtitle =
    hasMicrosoft && !hasMagicLink
      ? "Sign in with your organization Microsoft account."
      : hasMicrosoft
        ? "Sign in with Microsoft SSO or a one-time email link."
        : "Enter your email to receive a one-time sign-in link.";

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border bg-card">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight">Sign in to {brand}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      {sentTo ? (
        <Card className="flex flex-col items-center gap-4 p-6 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border bg-background">
            <Mail className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Check your inbox</h2>
            <p className="text-sm text-muted-foreground">We sent a one-time sign-in link to</p>
            <p className="font-mono text-sm font-medium">{sentTo}</p>
          </div>
          <p className="text-xs text-muted-foreground">The link expires in 10 minutes.</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSentTo(null);
              mutation.reset();
            }}
            className="w-full"
          >
            Use a different email
          </Button>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4 p-6">
          {hasMicrosoft && (
            <Button
              type="button"
              variant={hasMagicLink ? "outline" : "default"}
              disabled={ssoMutation.isPending}
              onClick={() => ssoMutation.mutate()}
              className="w-full"
            >
              <MicrosoftMark />
              {ssoMutation.isPending ? "Redirecting to Microsoft…" : "Continue with Microsoft"}
            </Button>
          )}

          {hasMicrosoft && hasMagicLink && (
            <div className="relative flex items-center justify-center">
              <span className="w-full border-t" />
              <span className="bg-card px-2 text-xs text-muted-foreground">or</span>
              <span className="w-full border-t" />
            </div>
          )}

          {hasMagicLink && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus={!hasMicrosoft}
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={mutation.isPending} className="w-full">
                {mutation.isPending ? "Sending link…" : "Continue with email"}
              </Button>
            </form>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {errorMessage}
            </div>
          )}
        </Card>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Zero-PII OAuth 2.1 tokens · Connected services only receive your anonymous ID
      </p>
    </div>
  );
}

function ConsentView({ brand }: { brand: string }) {
  const params = new URLSearchParams(window.location.search);
  const redirectUri = params.get("redirect_uri") ?? "";
  const resource = params.get("resource") ?? "";
  const scopes = (params.get("scope") ?? "openid offline_access").split(/\s+/).filter(Boolean);

  let appHost = "Connected application";
  try {
    if (redirectUri) appHost = new URL(redirectUri).host;
  } catch {
    // keep default label
  }

  let resourceLabel = resource;
  try {
    if (resource) {
      const u = new URL(resource);
      resourceLabel = `${u.host}${u.pathname}`;
    }
  } catch {
    // keep raw value
  }

  const mutation = useMutation({
    mutationFn: (accept: boolean) => submitConsent(accept, window.location.search.slice(1)),
    onSuccess: (redirectUrl) => {
      window.location.assign(redirectUrl);
    },
  });

  const errorMessage = mutation.error instanceof Error ? mutation.error.message : "";

  return (
    <div className="flex w-full max-w-[400px] flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border bg-card">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight">Authorize {appHost}</h1>
        <p className="text-sm text-muted-foreground">Review access requested via {brand} Auth.</p>
      </div>

      <Card className="flex flex-col gap-4 p-6">
        <div className="space-y-2 rounded-md border bg-background/50 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Application</span>
            <span className="font-mono font-medium">{appHost}</span>
          </div>
          {resourceLabel && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">MCP Service</span>
              <span className="truncate font-mono font-medium">{resourceLabel}</span>
            </div>
          )}
        </div>

        <ul className="space-y-2 text-xs text-muted-foreground">
          <li className="flex items-start gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" />
            <span>
              Verify your anonymous account ID (<code>sub</code>) — your email is not shared.
            </span>
          </li>
          {scopes.includes("offline_access") && (
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" />
              <span>Keep your session active without signing in again every hour.</span>
            </li>
          )}
        </ul>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex gap-2">
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(true)}
            className="flex-1"
          >
            {mutation.isPending ? "Authorizing…" : "Approve access"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(false)}
          >
            Cancel
          </Button>
        </div>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        OAuth 2.1 + PKCE · Scoped access token bound to this service
      </p>
    </div>
  );
}

export function App() {
  const config = useQuery({
    queryKey: ["auth-ui-config"],
    queryFn: getAuthUiConfig,
  });

  const brand = config.data?.brand ?? "mstack";
  const providers = config.data?.providers ?? ["magic-link"];
  const path = window.location.pathname;

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center p-6">
      <ThemeToggle />
      {path === "/consent" ? (
        <ConsentView brand={brand} />
      ) : (
        <SignInView brand={brand} providers={providers} />
      )}
    </main>
  );
}
