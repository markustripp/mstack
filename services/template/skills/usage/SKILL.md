---
name: usage
description: How to read, write, and back up data in this mstack service.
---

# Service usage

Viewers can read notes. Editors can also create notes. Only admins can take a backup. If access is denied, request the appropriate role from the app owner.

1. Call `notes_list` before creating duplicates.
2. Call `note_create` to store a note and emit a `service.note.created` pub/sub event.
3. Call `backup_snapshot` before risky bulk changes to save a `VACUUM INTO` copy.
