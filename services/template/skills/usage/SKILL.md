---
name: usage
description: How to read and write data in this mstack service.
---

# Service usage

Viewers can read notes. Editors can also create notes. If access is denied, request the appropriate role from the app owner.

1. Call `notes_list` before creating duplicates.
2. Call `note_create` to store a note and emit a `service.note.created` pub/sub event.
