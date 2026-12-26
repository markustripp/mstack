export type AuthUiConfig = {
  brand: string;
  providers: string[];
};

export async function getAuthUiConfig(): Promise<AuthUiConfig> {
  const res = await fetch("/api/auth-ui-config", { cache: "no-store" });
  if (!res.ok) return { brand: "mstack", providers: ["magic-link"] };
  return (await res.json()) as AuthUiConfig;
}

export async function requestMagicLink(email: string, callbackURL: string): Promise<void> {
  const res = await fetch("/api/auth/sign-in/magic-link", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, callbackURL }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(data.message ?? "Could not send sign-in link. Please try again.");
  }
}

export async function signInWithSocial(provider: "microsoft", callbackURL: string): Promise<string> {
  const res = await fetch("/api/auth/sign-in/social", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ provider, callbackURL, disableRedirect: true }),
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.message ?? "Could not start SSO sign-in. Please try again.");
  }
  return data.url;
}

export async function submitConsent(accept: boolean, oauthQuery: string): Promise<string> {
  const res = await fetch("/api/auth/oauth2/consent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ accept, oauth_query: oauthQuery }),
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.message ?? "Authorization request failed.");
  }
  return data.url;
}

export async function getConsentAccount() {
  const res = await fetch("/api/auth/get-session", { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load your account.");
  const session = await res.json();
  return (session?.user ?? null) as { id: string; name: string; email: string } | null;
}

export async function getClientName(clientId: string): Promise<string | null> {
  const query = new URLSearchParams({ client_id: clientId });
  const res = await fetch(`/api/auth/oauth2/public-client?${query}`, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()).client_name?.trim() || null;
}
