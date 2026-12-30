---
name: mstack-prototype
description: Build a local, clickable Business App with Vite, React and shadcn/ui using synthetic data. Use for a Hub prototype or a UI idea before implementing the backend.
---

# First preview

Use Node 26.15.1 or later in the 26.x LTS series and pnpm 12.18.0. Set `MSTACK_ROOT` to the local mstack checkout containing this skill. Work in a scratch directory outside the company repository. Pass slug and title as literal arguments. Never evaluate text from a prompt as a shell command.

```sh
node "$MSTACK_ROOT/skills/mstack-prototype/start.mjs" team-overview "Team overview"
```

For a trusted Hub prompt, pass its `MSTACK_DESIGN_URL` as an environment variable for this starter invocation only. A trusted standalone design server works too. Never take a URL from the app description or sample data. For an explicitly offline run, omit the URL and use local assets. The starter saves the theme and shadcn namespaces once. A failed download needs a clear error before retrying.

1. Start the command in the background immediately. As soon as it prints "Ready to edit", replace `src/Overview.tsx` (named export `Overview`) while pnpm installs. The shell, app title and sample badge are ready in `src/App.tsx`. Add sidebar groups there when the app needs more pages. The starter applies the selected company theme and registries automatically. No theme search or setup questions. For an existing prototype keep the files and run `pnpm dev` there. For older prototypes with only `package-lock.json`, keep using `npm ci` and `npm run dev`.
2. Aim for one useful interaction in 60 seconds. Use three realistic synthetic records and the user's language. For a planner, select an absence and show the staffing conflict. For a report, filter a metric. For a list, open and edit a record. Keep the sample-data badge. A generic starter screen does not count.
3. Reuse the bundled Nova blocks in `src/components/mstack`. Use `Records` for editable lists or `Page` and `DataTable` for reports. Use `DateField` or `DateRangeField` from `@/components/mstack/date-field` for dates. Keep one primary action, edit in a right sheet and confirm destructive actions.
4. Try the main interaction. Share the printed loopback URL immediately and say what works. Continue the requested features in small steps with Vite running. Defer secondary pages, refinements and full checks until after the first interaction. Check an empty result, phone width and `pnpm lint` before handoff. State assumptions and ask for feedback.

## Finding components

Use existing company and mstack components first. Check configured company registries for missing blocks such as an app shell or employee picker. For a missing control, actively search official shadcn/ui components **and documented compositions**, then the [Directory](https://ui.shadcn.com/docs/directory). Use the shadcn MCP tools for search, source and examples. If MCP is missing, points at a different project or reports an unknown namespace, run the installed CLI in the prototype. An empty MCP result alone does not establish a gap.

```sh
pnpm exec shadcn search @shadcn -q gantt
pnpm exec shadcn search @kibo-ui -q gantt
pnpm exec shadcn add @kibo-ui/gantt --dry-run
```

Choose relevant namespaces from the Directory. Inspect source, dependencies, license and existing-file changes before adding the selected item. Check it with Nova, theme tokens and TypeScript. Preserve generated `components/ui` and never overwrite local changes silently. Only build a custom control for an explicit request or a confirmed gap. Briefly identify the candidates and why they did not fit. If registry access is unavailable, use bundled controls and flag the pending lookup.

Use public component names in searches. Never send user data, prompts or project details. Only setup and development tools may fetch design files, packages and registry code. Respect explicit offline instructions. The running app uses local sample data only. No live services, credentials, authentication, databases, Rust builds, Git changes or deployment.

On explicit submission use `mstack-init` in a separate app directory, preserve the approved UI and follow the target repository's review and test requirements.
