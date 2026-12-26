import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Blocks, ChevronRight, Eye, KeyRound, Mail, Moon, RefreshCw, Server, ShieldCheck, Sun, UserRound } from "lucide-react";

import { getAuthUiConfig, getClientName, getConsentAccount, requestMagicLink, signInWithSocial, submitConsent } from "@/api/auth";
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
        Only continue if you started this sign-in.
      </p>
    </div>
  );
}

const permissions: Record<string, string> = {
  openid: "Confirm your identity and sign you in.",
  offline_access: "Stay connected when you’re away.",
  email: "Read your email address and verification status.",
  profile: "Read your name and profile picture.",
};

function ConsentView({ brand }: { brand: string }) {
  const params = new URLSearchParams(window.location.search);
  const clientId = params.get("client_id") ?? "";
  const redirect = params.get("redirect_uri") ?? "";
  const resources = params.getAll("resource");
  const scopes = (params.get("scope") ?? "").split(/\s+/).filter(Boolean);
  const claims = Object.keys(JSON.parse(params.get("claims") || "{}")?.userinfo ?? {});
  const host = URL.parse(redirect)?.host;
  const clientUrl = URL.parse(clientId);
  const account = useQuery({ queryKey: ["account"], queryFn: getConsentAccount, retry: false });
  const client = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => getClientName(clientId),
    enabled: !!clientId,
    retry: false,
  });
  const user = account.data;
  const name = user?.name || user?.email;
  const mutation = useMutation({
    mutationFn: async (accept: boolean) => {
      if (accept && (!user?.id || (await getConsentAccount())?.id !== user.id)) {
        throw new Error("Your account changed. Reload this page to review access again.");
      }
      return submitConsent(accept, window.location.search.slice(1));
    },
    onSuccess: (redirectUrl) => window.location.assign(redirectUrl),
  });

  return (
    <div className="grid w-full max-w-[860px] overflow-hidden rounded-xl border bg-background text-sm [overflow-wrap:anywhere] md:grid-cols-[39%_1fr]">
      <section className="min-w-0 space-y-5 p-5 md:p-7">
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="grid size-12 place-items-center rounded-full border bg-muted/50">
            <Blocks className="size-6" />
          </span>
          <ArrowLeftRight className="size-4 text-muted-foreground" />
          <span className="grid size-12 place-items-center rounded-full border bg-muted font-semibold">
            {name ? name[0].toUpperCase() : <UserRound className="size-5" />}
          </span>
        </div>
        <div className="space-y-3">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance">
            <bdi>{client.data || host || "An application"}</bdi> is requesting access to your {brand} account
          </h1>
          <p className="leading-relaxed text-muted-foreground">
            {client.data && <>The app provided its own name. </>}
            {clientUrl?.protocol === "https:" && <>Request from <strong className="text-foreground">{clientUrl.host}</strong>. </>}
            You’ll return to <strong className="font-medium text-foreground"><bdi>{host || redirect}</bdi></strong>.
            Only continue if you trust this app.
          </p>
        </div>
        <div className="rounded-lg border bg-muted/50 px-3 py-2.5">
          <p className="text-xs text-muted-foreground">Signed in as</p>
          {user ? (
            <div className="mt-1">
              <p className="font-medium">{name}</p>
              {user.email !== name && <p className="text-muted-foreground">{user.email}</p>}
            </div>
          ) : (
            <p role="status">{account.isPending ? "Loading account…" : "Account unavailable. Restart sign-in."}</p>
          )}
        </div>
      </section>

      <section className="flex min-w-0 flex-col divide-y border-t bg-muted/25 md:border-t-0 md:border-l">
        {(scopes.length > 0 || claims.length > 0) && (
          <div className="space-y-4 p-5 md:p-6">
            <h2 className="text-muted-foreground">Account permissions</h2>
            {scopes.map((scope) => {
              const Icon = scope === "openid" ? KeyRound : scope === "offline_access" ? RefreshCw : Eye;
              return (
                <div key={scope} className="flex items-start gap-3">
                  <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span>{Object.hasOwn(permissions, scope) ? permissions[scope] : scope}</span>
                </div>
              );
            })}
            {claims.length > 0 && (
              <div className="flex items-start gap-3">
                <Eye className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span>Read these account fields: {claims.join(", ")}</span>
              </div>
            )}
          </div>
        )}
        {resources.length > 0 && (
          <div className="space-y-3 p-5 md:p-6">
            <h2 className="text-muted-foreground">MCP access</h2>
            {resources.map((resource) => (
              <div key={resource} className="flex items-start gap-3">
                <Server className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium"><bdi>{resource}</bdi></p>
                  <p className="mt-1 text-muted-foreground">The app can use tools with your existing permissions on this service.</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <details className="group flex-1 p-5 md:px-6">
          <summary className="flex cursor-pointer items-center justify-between font-medium">
            Connection details
            <ChevronRight className="size-4 text-muted-foreground group-open:rotate-90" />
          </summary>
          <dl className="mt-4 space-y-1 text-xs">
            <dt className="text-muted-foreground">Client ID</dt>
            <dd className="font-mono">{clientId}</dd>
            <dt className="pt-2 text-muted-foreground">Redirect URI</dt>
            <dd className="font-mono">{redirect}</dd>
          </dl>
        </details>
        <div className="space-y-3 p-4">
          {mutation.error && <p role="alert" className="text-destructive">{mutation.error.message}</p>}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="rounded-md" disabled={mutation.isPending} onClick={() => mutation.mutate(false)}>
              Deny
            </Button>
            <Button className="rounded-md" disabled={!user || client.isPending || mutation.isPending} onClick={() => mutation.mutate(true)}>
              {mutation.isPending && mutation.variables ? "Allowing…" : "Allow access"}
            </Button>
          </div>
        </div>
      </section>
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
    <main className="relative flex min-h-svh flex-col items-center justify-center px-3 py-16 sm:px-6">
      <ThemeToggle />
      {path === "/consent" ? (
        <ConsentView brand={brand} />
      ) : (
        <SignInView brand={brand} providers={providers} />
      )}
    </main>
  );
}
