import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogIn, LogOut, Plus, ShieldCheck } from "lucide-react";

import { ApiError, createNote, getAccessToken, getHealth, listNotes, logout } from "@/api/mcp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/mstack/form-fields";
import { Page } from "@/components/mstack/page";
import { RecordSheet } from "@/components/mstack/record-sheet";
import { Textarea } from "@/components/ui/textarea";

export function App() {
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);

  const health = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
  });

  const session = useQuery({
    queryKey: ["session"],
    queryFn: () => getAccessToken(),
    retry: false,
  });

  const signedIn = Boolean(session.data);

  const notes = useQuery({
    queryKey: ["notes"],
    queryFn: listNotes,
    enabled: signedIn,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(["session"], null);
      queryClient.removeQueries({ queryKey: ["notes"] });
    },
  });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-card">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight">mstack service</h1>
            <p className="text-xs text-muted-foreground">Rust MCP + PostgreSQL + Vite SPA</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{health.data?.ok ? `healthy · ${health.data.host}` : "checking…"}</Badge>
          {signedIn && (
            <Button
              variant="ghost"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          )}
        </div>
      </header>

      {!session.isLoading && !signedIn ? (
        <Card className="flex flex-col m-6 items-start gap-4 p-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">Sign in with OAuth 2.1</h2>
            <p className="text-sm text-muted-foreground">
              Authenticate via your mstack auth server. Access tokens stay in memory; refresh tokens stay
              HttpOnly on the Rust server.
            </p>
          </div>
          <a
            href="/auth/login"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <LogIn className="h-4 w-4" />
            Sign in
          </a>
        </Card>
      ) : (
        <Page
          title="Notes"
          actions={
            <Button disabled={!signedIn} onClick={() => setAdding(true)}>
              <Plus />
              Add note
            </Button>
          }
        >
          {adding && signedIn && (
            <RecordSheet
              title="Add note"
              onClose={() => setAdding(false)}
              onSave={async (data) => {
                const title = String(data.get("title") ?? "").trim();
                if (!title) throw new Error("Enter a title.");
                await createNote(title, String(data.get("body") ?? "").trim());
                void queryClient.invalidateQueries({ queryKey: ["notes"] });
              }}
            >
              <TextField name="title" label="Title" required />
              <Textarea name="body" aria-label="Body" placeholder="Markdown or plain text…" />
            </RecordSheet>
          )}
          {notes.error instanceof ApiError && (
            <p role="alert" className="text-sm text-destructive">
              {notes.error.message}
            </p>
          )}
          {notes.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading notes…</p>
          ) : notes.data?.notes.length === 0 ? (
            <Card className="p-6 text-sm text-muted-foreground">
              No notes yet. Select Add note or call <code>note_create</code> from your MCP client.
            </Card>
          ) : (
            <div className="space-y-2.5">
              {notes.data?.notes.map((note) => (
                <Card key={note.id} className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-medium">{note.title}</h3>
                    <span className="text-xs text-muted-foreground">
                      {new Date(note.created_at).toLocaleString()}
                    </span>
                  </div>
                  {note.body && (
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{note.body}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </Page>
      )}
    </div>
  );
}
