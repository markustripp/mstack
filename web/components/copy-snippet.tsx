'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

type SnippetTab = {
  id: string
  label: string
  hint: string
  command: string
}

const TABS: SnippetTab[] = [
  {
    id: 'claude-code',
    label: 'Claude Code',
    hint: 'Connect to the live public read-only Headcode CMS v4 MCP demo (built on mstack).',
    command: 'claude mcp add --transport http headcode-demo https://v4.headcodecms.com/mcp',
  },
  {
    id: 'clone',
    label: 'Clone mstack',
    hint: 'Start a single-tenant Rust MCP service locally in under a minute.',
    command: 'git clone https://github.com/markustripp/mstack.git && cd mstack/services/template && cargo run',
  },
  {
    id: 'smoke',
    label: 'Smoke Test',
    hint: 'Verify protocol initialization, tool discovery, and embedded MCP skills live.',
    command: 'node services/template/scripts/smoke.mjs https://v4.headcodecms.com/mcp',
  },
]

export function CopySnippet() {
  const [activeId, setActiveId] = useState<string>(TABS[0].id)
  const [copied, setCopied] = useState(false)

  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0]

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(active.command)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable in non-secure contexts
    }
  }

  return (
    <div className="mt-10 overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Quickstart commands">
          {TABS.map((tab) => {
            const isActive = tab.id === active.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveId(tab.id)
                  setCopied(false)
                }}
                className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              Copy
            </>
          )}
        </button>
      </div>

      <div className="px-4 py-4 sm:px-5">
        <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground sm:text-sm">
          <code>
            <span className="select-none text-muted-foreground">$ </span>
            {active.command}
          </code>
        </pre>
        <p className="mt-3 text-xs text-muted-foreground">{active.hint}</p>
      </div>
    </div>
  )
}
