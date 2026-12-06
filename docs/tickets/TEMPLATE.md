# Ticket template (GYM-100)

Every ticket in `frontend-tickets.md` has the three parts below. A ticket missing a part is sent back before it is built. Write in plain words: no section sign, no long dashes.

```
## GYM-n Short title that says what the user gets
**Layer:** 0 to 5 (name)
**Skills:** `skill:...`, `skill:qa`
**Storyboard step:** the screen number and name
**Build**
- Asked for by Ryan on YYYY-MM-DD (how: voice, chat, tap): what he said. Words in quotation marks come from the notes of what he said aloud and may not be word for word.
- How to build it: the screen and control, what happens on tap, the data (tables, fields, service calls), and the files or functions where it helps.
- Open point: anything Ryan has not decided. Never build a guess as if he chose it.
**Testing** (per GYM-100: every function is tested 10 times, and the formatting is checked 10 times at phone, tablet and desktop)
- Every function tested 10 times: list each one.
- Edge cases: empty, too long, offline, wrong input, Free and Pro.
- Formatting checked 10 times at phone, tablet and desktop: nothing cut off, nothing overlapping a button, no text bleeding over.
**Function review** (each is checked before release, per GYM-80)
- One line per function, in the form it will be checked.
**Acceptance**
- [ ] What Ryan will see, as a yes or no question.
- [ ] It holds on phone, tablet and web.
- [ ] Nothing in this ticket ships to production until GYM-n.1 has passed.
**Skill tasks**
- [ ] GYM-n.1 skill:qa: Follow-up validation, run separately with fresh context, against the testing list above.
- [ ] GYM-n.2 Function review: go through each function review line and record the result.
---
```

The three parts are: what Ryan said (first Build line), how to build it (the other Build lines), and how it is tested (Testing, Function review, Acceptance and the check task).
