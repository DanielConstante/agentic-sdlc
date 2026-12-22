# Design data work so it can really run

Before writing a one-off script, ask who runs it, and on which machine. If nobody can, it is not a delivery.

Prefer, in order: a scheduled job that repairs data safely and can run twice; an admin action with a preview, a confirmation and a result count; a migration for what must happen before the new code runs. Keep release steps fast. Every data change is limited in size, can be repeated, and reports what it did. Take or confirm a backup before anything destructive.
