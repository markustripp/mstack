import { Layers } from "lucide-react"
import { AppShell } from "@/components/mstack/app-shell"
import { Badge } from "@/components/ui/badge"
import { Overview } from "./Overview"
import { title } from "./title"

export function App() {
  return (
    <AppShell
      brand={<Layers className="size-5 shrink-0" />}
      active={title}
      tools={<Badge variant="secondary">Sample data</Badge>}
    >
      <Overview />
    </AppShell>
  )
}
