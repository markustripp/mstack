import { useState, type ReactNode } from "react"
import { ChevronDown, ChevronRight, Search, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  SidebarProvider,
  Sidebar,
  SidebarTrigger,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarInset,
  useSidebar,
} from "@/components/ui/sidebar"

type Group = { label: string; collapsed?: boolean; items: { name: string; icon: LucideIcon }[] }
type ShellProps = {
  brand: ReactNode
  groups?: Group[]
  active: string
  onNavigate?: (name: string) => void
  account?: ReactNode
  tools?: ReactNode
  searchLabel?: string
  children: ReactNode
}

export function AppShell(props: ShellProps) {
  return (
    <SidebarProvider>
      <Workspace {...props} />
    </SidebarProvider>
  )
}

function Workspace({
  brand,
  groups = [],
  active,
  onNavigate,
  account,
  tools,
  searchLabel = "Find page",
  children,
}: ShellProps) {
  const { state, isMobile, setOpenMobile } = useSidebar()
  const compact = state === "collapsed" && !isMobile
  const [search, setSearch] = useState(false)
  const [closed, setClosed] = useState(() =>
    groups.map(
      (g) =>
        (localStorage.getItem("nav:" + g.label) ?? String(!!g.collapsed)) === "true" &&
        !g.items.some((i) => i.name === active),
    ),
  )
  const current = groups.find((g) => g.items.some((i) => i.name === active))
  function collapse(index: number, value: boolean) {
    setClosed((prev) => prev.map((v, i) => (i === index ? value : v)))
    localStorage.setItem("nav:" + groups[index].label, String(value))
  }
  function navigate(name: string, index: number) {
    collapse(index, false)
    setOpenMobile(false)
    setSearch(false)
    onNavigate?.(name)
  }
  return (
    <>
      {!!groups.length && (
        <Sidebar collapsible="icon">
          <SidebarHeader className="h-14 justify-center border-b border-sidebar-border">
            <div className="flex items-center gap-2 overflow-hidden px-1 text-sm font-semibold whitespace-nowrap">
              {brand}
            </div>
          </SidebarHeader>
          <SidebarContent className="gap-0">
            {groups.map((group, index) => (
              <SidebarGroup key={group.label}>
                {!compact && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="justify-between text-xs text-sidebar-foreground/70 aria-expanded:bg-transparent aria-expanded:text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    aria-expanded={!closed[index]}
                    onClick={() => collapse(index, !closed[index])}
                  >
                    {group.label}
                    <ChevronDown className={closed[index] ? "-rotate-90" : ""} />
                  </Button>
                )}
                {(compact || !closed[index]) && (
                  <SidebarMenu>
                    {group.items.map(({ name, icon: Icon }) => (
                      <SidebarMenuItem key={name}>
                        <SidebarMenuButton
                          aria-label={name}
                          tooltip={name}
                          isActive={active === name}
                          onClick={() => navigate(name, index)}
                        >
                          <Icon />
                          <span>{name}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                )}
              </SidebarGroup>
            ))}
          </SidebarContent>
          {account && (
            <SidebarFooter className="overflow-hidden border-t border-sidebar-border">
              {account}
            </SidebarFooter>
          )}
        </Sidebar>
      )}
      <SidebarInset className="min-w-0">
        <header className="flex h-14 items-center gap-2 border-b px-4 text-sm">
          {groups.length ? <SidebarTrigger aria-label="Toggle navigation" /> : brand}
          {current && (
            <span className="hidden items-center gap-2 text-muted-foreground sm:flex">
              {current.label}
              <ChevronRight className="size-3" />
            </span>
          )}
          <span className="truncate font-medium">{active}</span>
          <div className="ml-auto flex items-center gap-2">
            {!!groups.length && (
              <Button
                variant="outline"
                size="sm"
                aria-label={searchLabel}
                onClick={() => setSearch(true)}
                ref={() => {
                  function shortcut(e: KeyboardEvent) {
                    if (
                      (e.metaKey || e.ctrlKey) &&
                      e.key.toLowerCase() === "k" &&
                      !document.querySelector('[aria-modal="true"]')
                    ) {
                      e.preventDefault()
                      setSearch(true)
                    }
                  }
                  window.addEventListener("keydown", shortcut)
                  return () => window.removeEventListener("keydown", shortcut)
                }}
              >
                <Search />
                <span className="hidden text-muted-foreground sm:inline">{searchLabel} · ⌘K</span>
              </Button>
            )}
            {tools}
            {!groups.length && account}
          </div>
        </header>
        {children}
      </SidebarInset>
      {search && (
        <CommandDialog open onOpenChange={setSearch} title={searchLabel}>
          <Command>
            <CommandInput placeholder={searchLabel + "…"} />
            <CommandList>
              <CommandEmpty>No pages found.</CommandEmpty>
              {groups.map((g, index) =>
                g.items.map(({ name, icon: Icon }) => (
                  <CommandItem key={name} value={name} onSelect={() => navigate(name, index)}>
                    <Icon />
                    {name}
                  </CommandItem>
                )),
              )}
            </CommandList>
          </Command>
        </CommandDialog>
      )}
    </>
  )
}
