import { ArrowDown, ArrowUpRight } from 'lucide-react'
import Image from 'next/image'
import { CopySnippet } from '@/components/copy-snippet'

const BENEFITS = [
  {
    title: 'Security & Governance',
    body: 'One OAuth 2.1 login, granular role permissions, zero PII in app databases, and instant access revocation across every AI client.',
  },
  {
    title: 'EU-Compliant & Self-Hosted',
    body: 'Runs on your own European servers. 100% open source, zero vendor lock-in, full ownership of code, data, and runtime.',
  },
  {
    title: 'Fast & Effortlessly Scalable',
    body: 'Compiled Rust built on Anthropic’s official rmcp SDK — native speed at ~5 MB RAM per service, scaling smoothly from one VPS to a cluster.',
  },
  {
    title: 'One Stack, Zero Sprawl',
    body: 'Fixed architectural guardrails so AI-built internal apps stay clean, predictable, and maintainable instead of becoming shadow IT.',
  },
]

const HUB_LIFECYCLE = [
  {
    step: '01',
    title: 'Build in private',
    detail:
      'Any engineer or AI coding agent spins up a new mstack service — an MCP backend, a Next.js Web App, or a Claude App — and registers it in mstack-hub as a private draft visible only to its owner.',
  },
  {
    step: '02',
    title: 'Publish to the org catalog',
    detail:
      'Once ready, flip the app to published with usage guides, live /health telemetry, and clear role definitions. mstack-hub stays strictly in the control plane — it never proxies your traffic or adds latency.',
  },
  {
    step: '03',
    title: 'Bundle internal MCPs & external SaaS',
    detail:
      'Group internal services and external vendor MCPs (Shopify, HubSpot, Jira) into role bundles like Marketing or Engineering. Employees browse one App Store, connect Claude in seconds, or request time-limited access.',
  },
  {
    step: '04',
    title: 'Real-time Auth ↔ Hub role bridge',
    detail:
      'When Better Auth mints an OAuth 2.1 JWT for a service, it queries mstack-hub to inject the caller’s exact role (admin, editor, viewer). Revoke access in the App Store and every client loses access immediately.',
  },
  {
    step: '05',
    title: 'Deploy anywhere with Uncloud',
    detail:
      'Internal MCP containers run across Server 1 … Server n connected via Uncloud’s WireGuard mesh with automatic TLS. Start on a single €5.99/mo Hetzner server in Germany and add nodes without Kubernetes overhead.',
  },
]

const HUB_SCREENSHOTS = [
  {
    src: '/screenshots/mstack-hub-catalog.png',
    alt: 'mstack Hub App Catalog showing internal MCP services, Next.js web apps, external SaaS MCPs like HubSpot CRM and Shopify Store, live health status, role badges, bundles, and private drafts',
    eyebrow: 'App Catalog & Governance',
    title: 'Every internal & external AI tool in one place',
    caption:
      'Employees filter by MCP, Web-App, Claude-App, or External MCP, see live health telemetry, and get role-scoped access through team bundles like engineering and marketing.',
  },
  {
    src: '/screenshots/mstack-hub-new-app.png',
    alt: 'Create New Internal App modal in mstack Hub with multi-select components for Rust MCP Service, Next.js Web-App, and Claude App, App Name, description, private draft reservation, and Generate Starter Prompt button',
    eyebrow: 'Guided App Creation',
    title: 'From idea to governed draft in seconds',
    caption:
      'Select Rust MCP Service, Next.js Web-App, or Claude App, describe what the tool should do, reserve a private draft in the catalog, and generate a guardrailed starter prompt.',
  },
]

const SECRET_SAUCE = [
  {
    index: '01',
    title: 'Single-tenant by default (~5 MB RAM)',
    tag: 'Rust · rmcp · Turso',
    body: 'Multi-tenant SaaS adds massive complexity and blast radius just to save server memory. Because a compiled Rust + Turso binary uses ~5 MB of RAM, you can run clean, isolated single-tenant instances per service or customer on commodity EU hardware.',
  },
  {
    index: '02',
    title: 'Zero PII by architecture',
    tag: 'GDPR · (iss, sub)',
    body: 'Neither mstack services nor mstack-hub store email addresses, names, or passwords. Callers are identified strictly by (iss, sub) from verified JWTs, and onboarding uses SHA-256 hashed one-time invite tokens.',
  },
  {
    index: '03',
    title: 'One backend for humans and AI agents',
    tag: 'MCP-first · Next.js',
    body: 'Stop building a REST API for your web app and bolting on an MCP wrapper afterwards. Next.js apps authenticate with the same OAuth 2.1 flow and call /mcp directly — one permission check, one source of truth, zero duplicate APIs.',
  },
  {
    index: '04',
    title: 'Fixed guardrails against AI tech sprawl',
    tag: 'Opinionated Stack',
    body: 'AI makes generating code cheap, which makes architectural chaos expensive. Locking every internal tool onto Rust (rmcp), embedded zero-ops engines (Turso, DataFusion, Tantivy), Better Auth, and Next.js means any developer — or agent — understands every service immediately.',
  },
  {
    index: '05',
    title: 'Control plane without a data-plane bottleneck',
    tag: 'Catalog · Roles · Health',
    body: 'mstack-hub governs discovery, documentation, access requests, and role grants — while MCP calls go straight from Claude, ChatGPT, or Next.js to each service. Zero single point of failure, zero third-party SaaS credentials stored in the hub.',
  },
  {
    index: '06',
    title: 'Sovereign EU infrastructure, zero lock-in',
    tag: 'Open Standards · MIT',
    body: 'Built exclusively on open protocols: MCP, OAuth 2.1, SQLite/Parquet, Docker, and WireGuard. Self-host on Hetzner in Nuremberg, AWS Frankfurt, or your own bare metal — move servers in minutes and own every byte.',
  },
]

const LIVE_PROOF = [
  {
    name: 'headcodecms.com',
    role: 'Flagship Headcode CMS v4',
    description:
      'Production single-tenant headless CMS built on mstack — Rust rmcp backend, embedded Turso database, local media storage, and Next.js App Router frontend.',
    href: 'https://headcodecms.com',
  },
  {
    name: 'v4.headcodecms.com',
    role: 'Public read-only MCP demo',
    description:
      'Connect Claude Code, Claude Desktop, or any MCP client straight to a live production mstack service and inspect schemas, content, and embedded skills — no login required.',
    href: 'https://v4.headcodecms.com',
  },
  {
    name: 'github.com/markustripp/mstack',
    role: 'Open-source framework (MIT)',
    description:
      'Copy-and-own Rust kit registry, shared Better Auth OAuth 2.1 + CIMD service, starter template, smoke tests, and Uncloud deployment config.',
    href: 'https://github.com/markustripp/mstack',
  },
]

const SOCIAL_LINKS = [
  { label: 'GitHub', href: 'https://github.com/markustripp/mstack' },
  { label: 'mext.at', href: 'https://mext.at' },
  { label: 'X / Twitter', href: 'https://x.com/markustripp' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/markustripp/' },
]

function Container({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`mx-auto w-full max-w-5xl px-6 ${className}`}>{children}</div>
}

function DiagramCard({
  src,
  alt,
  width,
  height,
  caption,
  priority = false,
}: {
  src: string
  alt: string
  width: number
  height: number
  caption: string
  priority?: boolean
}) {
  return (
    <figure className="mt-10 overflow-hidden rounded-2xl border bg-card">
      <div className="bg-white p-4 sm:p-8">
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          priority={priority}
          className="mx-auto h-auto w-full max-w-4xl"
        />
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 font-mono text-xs text-muted-foreground">
        <span>{caption}</span>
        <span className="opacity-60">Excalidraw ❋ mstack</span>
      </figcaption>
    </figure>
  )
}

export default function HomePage() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <Container className="flex h-16 items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-foreground"
          >
            <span>mstack</span>
            <span className="text-muted-foreground" aria-hidden="true">
              ❋
            </span>
            <span className="text-muted-foreground">mstack-hub</span>
          </a>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex" aria-label="Primary">
            <a href="#architecture" className="transition-colors hover:text-foreground">
              Architecture
            </a>
            <a href="#mstack" className="transition-colors hover:text-foreground">
              mstack
            </a>
            <a href="#mstack-hub" className="transition-colors hover:text-foreground">
              mstack-hub
            </a>
            <a href="#secret-sauce" className="transition-colors hover:text-foreground">
              Secret Sauce
            </a>
            <a href="#demo" className="transition-colors hover:text-foreground">
              Live Proof
            </a>
          </nav>

          <a
            href="https://github.com/markustripp/mstack"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
          >
            GitHub
            <ArrowUpRight className="size-3.5" />
          </a>
        </Container>
      </header>

      <main className="flex-1">
        {/* Hero — Start with WHY (Simon Sinek) */}
        <section className="border-b py-16 md:py-24">
          <Container>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Sovereign AI Infrastructure ❋ Open Source
            </p>

            <h1 className="mt-6 max-w-4xl text-5xl font-extrabold leading-[0.98] tracking-[-0.05em] text-foreground sm:text-6xl md:text-7xl">
              Own your company’s AI software. Keep full control.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              AI makes it faster than ever for teams to build internal tools instead of renting
              another bloated SaaS. Without a shared foundation, that turns into shadow IT,
              scattered API keys, and unmaintainable prototypes.{' '}
              <span className="text-foreground">mstack</span> and{' '}
              <span className="text-foreground">mstack-hub</span> let IT say yes to AI-built
              software — secure, EU-compliant, on your own servers, and governed like a company App
              Store.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href="#architecture"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                How it works
                <ArrowDown className="size-4" />
              </a>
              <a
                href="#app-store"
                className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                See the App Store
                <ArrowDown className="size-4" />
              </a>
              <a
                href="https://github.com/markustripp/mstack"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                GitHub (MIT)
                <ArrowUpRight className="size-4" />
              </a>
            </div>

            <div className="mt-14 grid gap-6 border-t pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title}>
                  <h2 className="text-sm font-semibold tracking-tight text-foreground">
                    {benefit.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {benefit.body}
                  </p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Step 01 — AI Architecture */}
        <section id="architecture" className="border-b py-16 md:py-24">
          <Container>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              01 ❋ The Architecture Shift
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Software moves behind MCP.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              For twenty years, internal software meant isolated web dashboards, ad-hoc REST APIs,
              and shared API keys pasted into{' '}
              <code className="font-mono text-foreground">.env</code> files. In an AI-native
              organization, humans, AI chats, and autonomous workflows all cross{' '}
              <span className="text-foreground">one OAuth 2.1 boundary</span> to reach the exact
              same Model Context Protocol services.
            </p>

            <DiagramCard
              src="/diagrams/ai-architecture.png"
              alt="AI Architecture diagram showing Users and Triggers (Slack, Email, Cron) connecting via Internal Apps (Web, Claude), AI Chat (Claude, ChatGPT), External Apps (SaaS Web), and AI Workflows (eve, Mastra) across a Better Auth OAuth boundary to Internal MCP and External MCP services"
              width={1188}
              height={610}
              caption="Step 01 — AI Architecture: one Auth boundary across every human and agent client"
              priority
            />

            <div className="mt-10 grid gap-8 md:grid-cols-3">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.15em] text-foreground">
                  One Auth Boundary
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  <span className="text-foreground">Better Auth</span> issues short-lived OAuth 2.1
                  JWTs with PKCE and CIMD. Whether a user clicks a Next.js button, chats with Claude
                  or ChatGPT, or triggers an AI workflow, permissions are enforced per user — never
                  with shared static tokens.
                </p>
              </div>
              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.15em] text-foreground">
                  Internal MCPs
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Your proprietary data and workflows — CMS, PIM, inventory, finance, internal ops
                  — live as clean, single-tenant MCP services you own and self-host. Both your
                  internal web apps and AI agents call the exact same tools.
                </p>
              </div>
              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.15em] text-foreground">
                  External SaaS MCPs
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Vendors like Shopify, HubSpot, and Jira already ship native MCP servers. AI Chats
                  and workflows connect straight to them while your hub keeps discovery, docs, and
                  team onboarding in one place.
                </p>
              </div>
            </div>
          </Container>
        </section>

        {/* Step 02 — mstack */}
        <section id="mstack" className="border-b py-16 md:py-24">
          <Container>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              02 ❋ The Framework
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              mstack: fixed tech guardrails, zero sprawl.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              When AI builds internal apps without constraints, companies inherit five languages,
              seven databases, and ten broken auth implementations.{' '}
              <span className="text-foreground">mstack</span> is a copy-and-own blueprint that
              standardizes the entire stack — so teams only write domain logic.
            </p>

            <DiagramCard
              src="/diagrams/mstack.png"
              alt="mstack architecture diagram showing Better Auth on the left, a Rust MCP Service in the center with OAuth, RMCP (Rust MCP SDK), Service Logic, and embedded Turso (Relational), DataFusion (Analytics), and Tantivy (Search), and Next.js Web Apps on the right"
              width={1092}
              height={572}
              caption="Step 02 — mstack: single-tenant Rust MCP service, embedded engines & Next.js web apps"
            />

            <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              <div className="border-t pt-6">
                <h3 className="text-base font-semibold text-foreground">
                  RMCP (Rust MCP SDK) + Service Logic
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Built on Anthropic’s official <code className="font-mono text-foreground">rmcp</code>{' '}
                  Rust crate with Streamable HTTP and built-in <code className="font-mono text-foreground">skills-fs</code>.
                  Each service compiles to a tiny static binary using{' '}
                  <span className="text-foreground">5–8 MB RAM</span> — instant startup, predictable
                  latency, zero garbage-collector pauses.
                </p>
              </div>

              <div className="border-t pt-6">
                <h3 className="text-base font-semibold text-foreground">
                  Three embedded, zero-ops data engines
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Skip managing separate database clusters for every internal tool. Pick what your
                  service needs directly in-process:{' '}
                  <span className="text-foreground">Turso</span> (MVCC relational SQL),{' '}
                  <span className="text-foreground">Apache DataFusion</span> (columnar analytics &amp;
                  Parquet), and <span className="text-foreground">Tantivy</span> (full-text search).
                </p>
              </div>

              <div className="border-t pt-6">
                <h3 className="text-base font-semibold text-foreground">
                  Shared Better Auth (OAuth 2.1)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Deploy one lightweight auth service per organization. Every mstack backend verifies
                  signed RFC 9068 JWTs locally via JWKS and identifies users purely by{' '}
                  <code className="font-mono text-foreground">(iss, sub)</code> — keeping services
                  100% PII-free.
                </p>
              </div>

              <div className="border-t pt-6">
                <h3 className="text-base font-semibold text-foreground">
                  Next.js Web Apps — no duplicate REST layer
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Humans still love fast, bespoke interfaces. Next.js apps run the exact same OAuth
                  2.1 + PKCE login and invoke <code className="font-mono text-foreground">/mcp</code>{' '}
                  directly from server actions — one backend contract for both browsers and agents.
                </p>
              </div>
            </div>
          </Container>
        </section>

        {/* Step 03 — mstack-hub */}
        <section id="mstack-hub" className="border-b py-16 md:py-24">
          <Container>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              03 ❋ The Internal AI App Store
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              mstack-hub: governance everyone understands.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Spinning up an MCP service takes an afternoon. Making internal AI tools discoverable,
              secure, and effortless for Marketing, Sales, and Engineering is the real bottleneck.{' '}
              <span className="text-foreground">mstack-hub</span> solves it with a familiar metaphor:
              an <span className="text-foreground">App Store for your company</span>.
            </p>

            <DiagramCard
              src="/diagrams/mstack-hub.png"
              alt="mstack-hub diagram showing mstack-hub (Catalog, Roles, Access) synced with OAuth 2.1 Auth, governing Internal MCPs and Web Apps deployed via Uncloud across Server 1, Server 2, and Server n, alongside External SaaS tools like Shopify, HubSpot, and Jira"
              width={1092}
              height={613}
              caption="Step 03 — mstack-hub: Catalog, Roles & Access over Uncloud servers and External SaaS"
            />

            <ol className="mt-10 divide-y border-y">
              {HUB_LIFECYCLE.map((item) => (
                <li
                  key={item.step}
                  className="grid gap-3 py-6 md:grid-cols-[14rem_1fr] md:gap-8"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-muted-foreground">{item.step}</span>
                    <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                </li>
              ))}
            </ol>

            {/* Product Screenshots — Inside mstack-hub */}
            <div id="app-store" className="mt-16 scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Inside mstack-hub ❋ Live Production UI
                  </p>
                  <h3 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    What employees and IT admins actually see.
                  </h3>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  OAuth 2.1 PKCE · Next.js 16 · 5.3 MiB Rust backend
                </span>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {HUB_SCREENSHOTS.map((shot) => (
                  <figure
                    key={shot.src}
                    className="flex flex-col overflow-hidden rounded-2xl border bg-card"
                  >
                    <div className="flex items-center justify-between border-b bg-background/60 px-4 py-2.5">
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        <span className="size-2.5 rounded-full bg-white/15" />
                        <span className="size-2.5 rounded-full bg-white/15" />
                        <span className="size-2.5 rounded-full bg-white/15" />
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        apps.headcodecms.com
                      </span>
                      <span className="w-8" aria-hidden="true" />
                    </div>

                    <div className="bg-[#09090b]">
                      <Image
                        src={shot.src}
                        alt={shot.alt}
                        width={1304}
                        height={1724}
                        className="h-auto w-full"
                      />
                    </div>

                    <figcaption className="flex-1 border-t p-5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                        {shot.eyebrow}
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-foreground">{shot.title}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {shot.caption}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </Container>
        </section>

        {/* Secret Sauce */}
        <section id="secret-sauce" className="border-b py-16 md:py-24">
          <Container>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Why It Works ❋ The Secret Sauce
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Six architectural bets that change the math.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Every decision in <span className="text-foreground">mstack</span> removes an entire
              category of cloud cost, compliance friction, or operational glue.
            </p>

            <div className="mt-10 divide-y border-y">
              {SECRET_SAUCE.map((item) => (
                <div
                  key={item.index}
                  className="grid gap-4 py-7 md:grid-cols-[18rem_1fr] md:gap-10"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-muted-foreground">{item.index}</span>
                      <span className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground md:pt-7 md:text-base">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Live in Production */}
        <section id="demo" className="border-b py-16 md:py-24">
          <Container>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Proof In Production ❋ Live Today
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Not a slide deck. Running on one €5.99 server.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              The entire Headcode organization — CMS backend, OAuth 2.1 Auth server, and the{' '}
              <span className="text-foreground">mstack-hub</span> App Store shown above — runs live
              on a single ARM64 Hetzner VPS in Europe, serving Next.js frontends and live Claude
              clients today.
            </p>

            <div className="mt-10 divide-y border-y">
              {LIVE_PROOF.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group grid gap-2 py-6 transition-colors hover:bg-card/50 md:grid-cols-[18rem_1fr_auto] md:items-baseline md:gap-8 md:px-3"
                >
                  <div>
                    <div className="font-mono text-sm font-medium text-foreground">{item.name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{item.role}</div>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <ArrowUpRight className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground md:block" />
                </a>
              ))}
            </div>

            <CopySnippet />
          </Container>
        </section>
      </main>

      {/* Footer — mext.at signature finish */}
      <footer className="py-16 md:py-24">
        <Container>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Contact
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Let’s connect.
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
            Building an internal AI platform, exploring sovereign EU MCP infrastructure, or want a
            live walkthrough of <span className="text-foreground">mstack-hub</span>? Reach out.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="mailto:markus@mext.at"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 font-mono text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              markus@mext.at
              <ArrowUpRight className="size-3.5" />
            </a>
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border px-4 py-2 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {link.label}
                <ArrowUpRight className="size-3.5" />
              </a>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t pt-6 font-mono text-xs text-muted-foreground">
            <span>mstack ❋ mstack-hub</span>
            <span>© {new Date().getFullYear()} Markus Tripp</span>
          </div>
        </Container>
      </footer>
    </div>
  )
}
