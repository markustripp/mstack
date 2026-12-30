import { useRef, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

type Action = () => void | Promise<void>

export function Confirm({
  title,
  action,
  onConfirm,
  onCancel,
}: {
  title: string
  action: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Mount only while editing. A rejected save keeps the user's input intact.
export function RecordSheet({
  title,
  children,
  onSave,
  onDelete,
  onClose,
}: {
  title: string
  children: ReactNode
  onSave: (data: FormData) => void | Promise<void>
  onDelete?: Action
  onClose: () => void
}) {
  const form = useRef<HTMLFormElement>(null)
  const original = useRef<string | null>(null)
  // Custom selects update hidden inputs without firing React's onChange.
  const snapshot = (el: HTMLFormElement) => JSON.stringify([...new FormData(el)])
  const [confirm, setConfirm] = useState<"Delete" | "Discard" | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  function close() {
    if (busy || confirm) return
    if (form.current && original.current !== snapshot(form.current)) setConfirm("Discard")
    else onClose()
  }
  async function run(action: Action) {
    if (busy) return
    setBusy(true)
    setConfirm(null)
    setError("")
    try {
      await action()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes.")
      setBusy(false)
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          ref={(el) => {
            form.current = el
            if (el) original.current ??= snapshot(el)
          }}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            void run(() => onSave(data))
          }}
        >
          <fieldset disabled={busy} className="min-h-0 space-y-5 overflow-y-auto px-4 py-1">
            {children}
          </fieldset>
          {error && (
            <p role="alert" className="p-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <SheetFooter className="flex-row flex-wrap border-t">
            {onDelete && (
              <Button
                type="button"
                disabled={busy}
                variant="ghost"
                className="text-destructive"
                onClick={() => setConfirm("Delete")}
              >
                Delete
              </Button>
            )}
            <Button type="button" disabled={busy} className="ml-auto" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save
            </Button>
          </SheetFooter>
        </form>
        {confirm && (
          <Confirm
            action={confirm}
            title={confirm === "Delete" ? "Delete this record?" : "Discard changes?"}
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              if (confirm === "Delete" && onDelete) void run(onDelete)
              else onClose()
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
