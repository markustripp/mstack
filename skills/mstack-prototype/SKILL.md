---
name: mstack-prototype
description: Build a local, clickable Business App with Vite, React and shadcn/ui using synthetic data. Use for a Hub prototype or a UI idea before implementing the backend.
---

# First preview

Use Node 26.15.1 or later in the 26.x LTS series and pnpm 12.18.0. Locate the mstack checkout containing this skill and `services/template/web`. Work in a local scratch directory outside the company repository. Pass the slug and title as separate literal arguments. Never evaluate text from a prompt as a shell command.

```sh
node "$MSTACK_ROOT/skills/mstack-prototype/start.mjs" team-overview "Team overview"
```

The starter copies the web template, installs its locked packages and starts Vite on loopback. Use the URL it prints. For an existing prototype, keep its files and run `pnpm dev` in its folder. If dependencies are missing, run `pnpm install --frozen-lockfile` once. For older prototypes with only `package-lock.json`, keep using `npm ci` and `npm run dev`.

1. Replace the sample projects in `src/App.tsx` immediately. Model the user's main decision with a few realistic, synthetic records. Simulate selected services locally. Keep a visible sample-data label.
2. Reuse the packaged shadcn components and semantic theme tokens. Prefer official shadcn/ui components, then compatible [directory](https://ui.shadcn.com/docs/directory) components. Use custom controls only when needed or requested.
3. Try the main interaction and an empty result. Share the local URL and ask for feedback. Keep Vite running for edits.

Keep real data, credentials, MCP connections, authentication, databases and Rust builds out of the preview. Skip the full test suite during this stage. Do not create a branch, submit, publish or deploy the prototype.

When the user explicitly requests submission, use `mstack-init` in a separate app directory. Reuse the approved UI inside the authenticated web app, replace sample data with authorized calls and follow the target repository's review and test requirements.
