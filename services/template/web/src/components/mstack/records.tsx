import { useState, type ReactNode } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { toast, Toaster } from "@/components/ui/toast"
import { Page } from "./page"
import { DataTable } from "./data-table"
import { RecordSheet, Confirm } from "./record-sheet"

export function Records<T extends object>({
  title,
  description,
  name,
  data,
  columns,
  filters,
  fields,
  onSave,
  onDelete,
}: {
  title: string
  description?: string
  name: string
  data: T[]
  columns: ColumnDef<T>[]
  filters?: ReactNode
  fields: (row?: T) => ReactNode
  onSave: (data: FormData, row?: T) => void | Promise<void>
  onDelete?: (row: T) => void | Promise<void>
}) {
  const [editor, setEditor] = useState<{ row?: T } | null>(null)
  const [deleting, setDeleting] = useState<T | null>(null)
  const edit = (row: T) => setEditor({ row })
  async function remove(row: T) {
    await onDelete?.(row)
    toast.success("Deleted")
  }
  const editing = editor?.row
  const actions: ColumnDef<T> = {
    id: "actions",
    cell: ({ row }) => (
      <div className="flex justify-end">
        <Button variant="ghost" size="icon-sm" aria-label={"Edit " + name} onClick={() => edit(row.original)}>
          <Pencil />
        </Button>
        {onDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={"Delete " + name}
            onClick={() => setDeleting(row.original)}
          >
            <Trash2 />
          </Button>
        )}
      </div>
    ),
  }
  return (
    <Page
      title={title}
      description={description}
      filters={filters}
      actions={
        <Button onClick={() => setEditor({})}>
          <Plus />
          Add {name}
        </Button>
      }
    >
      <DataTable data={data} columns={[...columns, actions]} onOpen={edit} />
      {editor && (
        <RecordSheet
          title={(editor.row ? "Edit " : "Add ") + name}
          onClose={() => setEditor(null)}
          onSave={async (values) => {
            await onSave(values, editor.row)
            toast.success("Saved")
          }}
          onDelete={editing && onDelete ? () => remove(editing) : undefined}
        >
          {fields(editor.row)}
        </RecordSheet>
      )}
      {deleting && (
        <Confirm
          title={"Delete " + name + "?"}
          action="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            setDeleting(null)
            void remove(deleting).catch(() => toast.error("Could not delete " + name))
          }}
        />
      )}
      <Toaster className="sm:inset-x-4 sm:mx-auto" />
    </Page>
  )
}
