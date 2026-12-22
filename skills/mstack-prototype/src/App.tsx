import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { title } from './title'

const items = [
  { name: 'Spring collection', team: 'Design', next: 'Review the product photography' },
  { name: 'Summer campaign', team: 'Marketing', next: 'Approve the newsletter copy' },
  { name: 'Autumn catalogue', team: 'Production', next: 'Check the print proofs' },
]

export function App() {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(items[0])
  const matches = items.filter(item => item.name.toLowerCase().includes(query.toLowerCase().trim()))

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6 sm:py-16">
      <Badge variant="secondary">Local prototype · Sample data</Badge>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <Card>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Input aria-label="Search projects" placeholder="Search projects" value={query}
              onChange={event => setQuery(event.target.value)} />
            {matches.map(item => (
              <Button key={item.name} className="w-full cursor-pointer justify-start"
                variant={item === selected ? 'secondary' : 'ghost'}
                aria-pressed={item === selected} onClick={() => setSelected(item)}>{item.name}</Button>
            ))}
            {!matches.length && <p className="p-3 text-muted-foreground">No matching projects.</p>}
          </div>
          <section aria-live="polite" className="rounded-2xl bg-muted/50 p-5">
            <p className="text-xs text-muted-foreground">Selected project</p>
            <h2 className="mt-1 text-lg font-medium">{selected.name}</h2>
            <p className="mt-4 text-xs text-muted-foreground">Next step · {selected.team}</p>
            <p className="mt-1">{selected.next}</p>
          </section>
        </CardContent>
      </Card>
    </main>
  )
}
