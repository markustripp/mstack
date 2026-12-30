import type { ReactNode } from "react"

export function Page({
  title,
  description,
  actions,
  filters,
  children,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  filters?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="min-w-0 space-y-6 p-4 md:p-8">
      <header className="flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div className="min-w-0 wrap-anywhere">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex max-w-full flex-wrap gap-2 sm:justify-end">{actions}</div>}
      </header>
      {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      {children}
    </section>
  )
}
