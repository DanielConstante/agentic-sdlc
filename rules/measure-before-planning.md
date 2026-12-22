# Read the code before describing it

Do not state how the system behaves until you have opened the file that controls it, in this session. Search hits, file names, notes and ticket wording are leads, not evidence.

Before a plan: search for the idea under several names, open the hits, read handlers with all their guards, read what they return, read every caller of a shared component, and read the CI workflows if dependencies or builds change.

- Cite `file:line` for each claim about current behaviour.
- Start with what exists, then what is missing.
- If the ticket is wrong, say so.
- "Probably" does not make a guess acceptable: read it, or say you have not.
- When a later finding contradicts the plan, correct the plan.
