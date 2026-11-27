// Minimal, zero-build shadcn/ui HTML views for /sign-in (login-05 style) and /consent.
// Uses the exact warm-stone oklch palette, radii, and Inter typography from Headcode Admin.

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout({ title, brand, body }) {
  const safeTitle = escapeHtml(title);
  const safeBrand = escapeHtml(brand);
  return `<!doctype html>
<html lang="en" class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} — ${safeBrand}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
  <script>
    (function(){
      var s = localStorage.getItem('mstack-auth-theme');
      var dark = s === 'light' ? false : s === 'dark' ? true : true;
      document.documentElement.classList.toggle('dark', dark);
    })();
  </script>
  <style>
    :root {
      --background: oklch(1 0 0);
      --foreground: oklch(0.147 0.004 49.3);
      --card: oklch(1 0 0);
      --card-foreground: oklch(0.147 0.004 49.3);
      --primary: oklch(0.214 0.009 43.1);
      --primary-foreground: oklch(0.986 0.002 67.8);
      --secondary: oklch(0.96 0.002 17.2);
      --secondary-foreground: oklch(0.214 0.009 43.1);
      --muted: oklch(0.96 0.002 17.2);
      --muted-foreground: oklch(0.547 0.021 43.1);
      --destructive: oklch(0.577 0.245 27.325);
      --border: oklch(0.922 0.005 34.3);
      --input: oklch(0.922 0.005 34.3);
      --ring: oklch(0.714 0.014 41.2);
      --radius: 0.625rem;
    }
    .dark {
      --background: oklch(0.147 0.004 49.3);
      --foreground: oklch(0.986 0.002 67.8);
      --card: oklch(0.214 0.009 43.1);
      --card-foreground: oklch(0.986 0.002 67.8);
      --primary: oklch(0.922 0.005 34.3);
      --primary-foreground: oklch(0.214 0.009 43.1);
      --secondary: oklch(0.268 0.011 36.5);
      --secondary-foreground: oklch(0.986 0.002 67.8);
      --muted: oklch(0.268 0.011 36.5);
      --muted-foreground: oklch(0.714 0.014 41.2);
      --destructive: oklch(0.704 0.191 22.216);
      --border: oklch(1 0 0 / 10%);
      --input: oklch(1 0 0 / 15%);
      --ring: oklch(0.547 0.021 43.1);
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      min-height: 100svh;
      background: var(--background);
      color: var(--foreground);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
      font-size: 14px;
      line-height: 1.5;
    }
    .page {
      min-height: 100svh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      position: relative;
    }
    .theme-btn {
      position: fixed;
      top: 16px;
      right: 16px;
      width: 36px;
      height: 36px;
      border-radius: calc(var(--radius) * 0.8);
      border: 1px solid var(--border);
      background: transparent;
      color: var(--muted-foreground);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 120ms, color 120ms;
    }
    .theme-btn:hover { background: var(--muted); color: var(--foreground); }
    .container {
      width: 100%;
      max-width: 380px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;
    }
    .brand-icon {
      width: 38px;
      height: 38px;
      border-radius: var(--radius);
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--foreground);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;
    }
    h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 1.25;
    }
    .subtitle {
      margin: 0;
      color: var(--muted-foreground);
      font-size: 14px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: calc(var(--radius) * 1.6);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    label {
      font-size: 13px;
      font-weight: 500;
      color: var(--foreground);
    }
    input[type="email"] {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: calc(var(--radius) * 0.8);
      border: 1px solid var(--input);
      background: transparent;
      color: var(--foreground);
      font-family: inherit;
      font-size: 14px;
      outline: none;
      transition: border-color 120ms, box-shadow 120ms;
    }
    .dark input[type="email"] { background: color-mix(in oklab, var(--input) 30%, transparent); }
    input[type="email"]::placeholder { color: var(--muted-foreground); }
    input[type="email"]:focus {
      border-color: var(--ring);
      box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 30%, transparent);
    }
    .btn {
      width: 100%;
      height: 40px;
      padding: 0 16px;
      border-radius: calc(var(--radius) * 0.8);
      border: 1px solid transparent;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      transition: opacity 120ms, background 120ms;
    }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-primary {
      background: var(--primary);
      color: var(--primary-foreground);
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.9; }
    .btn-outline {
      background: transparent;
      border-color: var(--border);
      color: var(--foreground);
    }
    .btn-outline:hover:not(:disabled) { background: var(--muted); }
    .btn-row { display: flex; flex-direction: column; gap: 10px; }
    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border-radius: calc(var(--radius) * 0.8);
      background: color-mix(in oklab, var(--muted) 55%, transparent);
      font-size: 13px;
    }
    .meta-label { color: var(--muted-foreground); shrink: 0; }
    .meta-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      color: var(--foreground);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .perms {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .perms li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 13px;
      color: var(--muted-foreground);
    }
    .perms svg { flex-shrink: 0; margin-top: 2px; color: var(--foreground); }
    .alert {
      border-radius: calc(var(--radius) * 0.9);
      padding: 12px 14px;
      font-size: 13px;
      display: none;
    }
    .alert.show { display: block; }
    .alert-error {
      background: color-mix(in oklab, var(--destructive) 12%, transparent);
      border: 1px solid color-mix(in oklab, var(--destructive) 30%, transparent);
      color: var(--destructive);
    }
    .sent-box {
      display: none;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
    }
    .sent-box.show { display: flex; }
    .sent-email {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
      color: var(--foreground);
      background: var(--muted);
      padding: 4px 10px;
      border-radius: 6px;
    }
    .footer {
      text-align: center;
      font-size: 12px;
      color: var(--muted-foreground);
    }
    .spin { animation: spin 0.9s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="page">
    <button type="button" class="theme-btn" id="theme-toggle" aria-label="Toggle theme" title="Toggle theme">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
    </button>
    <main class="container">
      ${body}
    </main>
  </div>
  <script>
    document.getElementById('theme-toggle').addEventListener('click', function() {
      var next = !document.documentElement.classList.contains('dark');
      document.documentElement.classList.toggle('dark', next);
      localStorage.setItem('mstack-auth-theme', next ? 'dark' : 'light');
    });
  </script>
</body>
</html>`;
}

export function renderSignIn({ brand }) {
  const safeBrand = escapeHtml(brand);
  const body = `
    <div class="header">
      <div class="brand-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>
      </div>
      <h1>Welcome to ${safeBrand}</h1>
      <p class="subtitle">Enter your email to receive a one-time sign-in link.</p>
    </div>

    <form id="signin-form" class="form" novalidate>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="email" required placeholder="you@example.com" autofocus />
      </div>
      <div id="err" class="alert alert-error" role="alert"></div>
      <button type="submit" id="submit-btn" class="btn btn-primary">
        <span id="submit-label">Continue with email</span>
      </button>
    </form>

    <div id="sent-box" class="card sent-box" role="status">
      <div class="brand-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
      </div>
      <div>
        <h1 style="font-size:17px;margin-bottom:4px;">Check your inbox</h1>
        <p class="subtitle">We sent a one-time sign-in link to</p>
      </div>
      <span id="sent-email" class="sent-email"></span>
      <p class="subtitle" style="font-size:12px;">The link expires in 10 minutes.</p>
      <button type="button" id="reset-btn" class="btn btn-outline">Use a different email</button>
    </div>

    <p class="footer">Passwordless sign-in · Zero-PII tokens for connected services</p>

    <script>
      (function() {
        var form = document.getElementById('signin-form');
        var emailInput = document.getElementById('email');
        var errBox = document.getElementById('err');
        var submitBtn = document.getElementById('submit-btn');
        var submitLabel = document.getElementById('submit-label');
        var sentBox = document.getElementById('sent-box');
        var sentEmail = document.getElementById('sent-email');
        var resetBtn = document.getElementById('reset-btn');

        function setError(msg) {
          errBox.textContent = msg || '';
          errBox.classList.toggle('show', Boolean(msg));
        }

        form.addEventListener('submit', async function(e) {
          e.preventDefault();
          var email = emailInput.value.trim();
          if (!email || !email.includes('@')) {
            setError('Please enter a valid email address.');
            emailInput.focus();
            return;
          }
          setError('');
          submitBtn.disabled = true;
          submitLabel.textContent = 'Sending link…';
          try {
            var cb = location.search.includes('client_id=')
              ? '/api/auth/oauth2/authorize' + location.search
              : '/';
            var res = await fetch('/api/auth/sign-in/magic-link', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ email: email, callbackURL: cb })
            });
            if (!res.ok) {
              var data = await res.json().catch(function() { return {}; });
              throw new Error(data.message || 'Could not send sign-in link. Please try again.');
            }
            sentEmail.textContent = email;
            form.classList.add('hidden');
            sentBox.classList.add('show');
          } catch (err) {
            setError(err && err.message ? err.message : 'Something went wrong.');
          } finally {
            submitBtn.disabled = false;
            submitLabel.textContent = 'Continue with email';
          }
        });

        resetBtn.addEventListener('click', function() {
          sentBox.classList.remove('show');
          form.classList.remove('hidden');
          setError('');
          emailInput.focus();
        });
      })();
    </script>`;

  return layout({ title: "Sign in", brand, body });
}

export function renderConsent({ brand, searchParams }) {
  const safeBrand = escapeHtml(brand);
  const redirectUri = searchParams.get("redirect_uri") ?? "";
  const resource = searchParams.get("resource") ?? "";
  const scopeRaw = searchParams.get("scope") ?? "openid offline_access";

  let appHost = "Connected application";
  try {
    if (redirectUri) appHost = new URL(redirectUri).host;
  } catch {}

  let resourceLabel = resource;
  try {
    if (resource) {
      const u = new URL(resource);
      resourceLabel = `${u.host}${u.pathname}`;
    }
  } catch {}

  const scopes = scopeRaw.split(/\s+/).filter(Boolean);
  const permItems = [];
  permItems.push("Verify your anonymous account ID (<code>sub</code>) — your email is not shared.");
  if (scopes.includes("offline_access")) {
    permItems.push("Keep your session active without signing in again every hour.");
  }

  const checkSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

  const body = `
    <div class="header">
      <div class="brand-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
      </div>
      <h1>Authorize ${escapeHtml(appHost)}</h1>
      <p class="subtitle">Review access requested via ${safeBrand} Auth.</p>
    </div>

    <div class="card">
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div class="meta-row">
          <span class="meta-label">Application</span>
          <span class="meta-val">${escapeHtml(appHost)}</span>
        </div>
        ${
          resourceLabel
            ? `<div class="meta-row">
          <span class="meta-label">MCP Service</span>
          <span class="meta-val">${escapeHtml(resourceLabel)}</span>
        </div>`
            : ""
        }
      </div>

      <ul class="perms">
        ${permItems.map((p) => `<li>${checkSvg}<span>${p}</span></li>`).join("")}
      </ul>

      <div id="err" class="alert alert-error" role="alert"></div>

      <div class="btn-row">
        <button type="button" id="approve-btn" class="btn btn-primary">Approve access</button>
        <button type="button" id="deny-btn" class="btn btn-outline">Cancel</button>
      </div>
    </div>

    <p class="footer">OAuth 2.1 + PKCE · Scoped access token bound to this service</p>

    <script>
      (function() {
        var approveBtn = document.getElementById('approve-btn');
        var denyBtn = document.getElementById('deny-btn');
        var errBox = document.getElementById('err');

        async function respond(accept) {
          errBox.classList.remove('show');
          approveBtn.disabled = true;
          denyBtn.disabled = true;
          approveBtn.textContent = accept ? 'Authorizing…' : 'Approve access';
          try {
            var res = await fetch('/api/auth/oauth2/consent', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ accept: accept, oauth_query: location.search.slice(1) })
            });
            var data = await res.json().catch(function() { return {}; });
            if (!res.ok || !data.url) {
              throw new Error(data.message || 'Authorization request failed.');
            }
            location.href = data.url;
          } catch (err) {
            errBox.textContent = err && err.message ? err.message : 'Something went wrong.';
            errBox.classList.add('show');
            approveBtn.disabled = false;
            denyBtn.disabled = false;
            approveBtn.textContent = 'Approve access';
          }
        }

        approveBtn.addEventListener('click', function() { respond(true); });
        denyBtn.addEventListener('click', function() { respond(false); });
      })();
    </script>`;

  return layout({ title: "Authorize", brand, body });
}
