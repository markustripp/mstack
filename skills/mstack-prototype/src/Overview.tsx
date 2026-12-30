import { useState } from "react"
import { Records } from "@/components/mstack/records"
import { TextField, SelectField, SearchField } from "@/components/mstack/form-fields"
import { DateField } from "@/components/mstack/date-field"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

const teams = ["Design", "Production", "Marketing"]
const stages = ["Planned", "In review", "Approved"]
const initial = [
  { id: 1, name: "Spring collection", team: "Design", stage: "In review", due: "2027-03-15" },
  { id: 2, name: "Summer campaign", team: "Marketing", stage: "Planned", due: "2027-06-01" },
  { id: 3, name: "Autumn catalogue", team: "Production", stage: "Approved", due: "2027-09-10" },
]

export function Overview() {
  const [rows, setRows] = useState(initial)
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get("q") ?? "")
  function filter(value: string) {
    const url = new URL(location.href)
    if (value) url.searchParams.set("q", value)
    else url.searchParams.delete("q")
    history.replaceState(null, "", url)
    setQuery(value)
  }
  return (
    <Records
      title="Projects"
      description="Plan upcoming releases with your team."
      name="project"
      data={rows.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()))}
      columns={[
        { accessorKey: "name", header: "Project" },
        { accessorKey: "team", header: "Team" },
        { accessorKey: "due", header: "Due" },
        {
          accessorKey: "stage",
          header: "Status",
          cell: ({ row }) => <Badge variant="outline">{row.original.stage}</Badge>,
        },
      ]}
      filters={
        <Input
          className="max-w-xs"
          type="search"
          aria-label="Search projects"
          placeholder="Search projects…"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
      }
      fields={(row) => (
        <>
          <TextField label="Project" name="name" defaultValue={row?.name} required />
          <DateField label="Due" name="due" defaultValue={row?.due} required />
          <SearchField label="Team" name="team" options={teams} defaultValue={row?.team} />
          <SelectField
            label="Status"
            name="stage"
            options={stages}
            defaultValue={row?.stage ?? stages[0]}
          />
        </>
      )}
      onSave={(form, row) => {
        const name = String(form.get("name") ?? "").trim()
        const due = String(form.get("due") ?? "")
        const team = String(form.get("team") ?? "")
        const stage = String(form.get("stage") ?? "")
        if (!name || !teams.includes(team) || !stages.includes(stage))
          throw new Error("Enter a project, team and status.")
        const item = { id: row?.id ?? Date.now(), name, team, stage, due }
        setRows(row ? rows.map((r) => (r.id === row.id ? item : r)) : [item, ...rows])
        filter("")
      }}
      onDelete={(row) => setRows(rows.filter((r) => r.id !== row.id))}
    />
  )
}
