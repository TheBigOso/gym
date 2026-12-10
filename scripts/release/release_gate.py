#!/usr/bin/env python3
"""Release gate (GYM-80.1): no MVP ticket goes to production until its check task and function review are done.

Usage:
  python3 -I scripts/release/release_gate.py [options]

Options:
  --tickets FILE          the tickets file (default: frontend-tickets.md at the repo root)
  --only GYM-07,GYM-241   limit the release to these tickets (default: every MVP ticket, see "Scope" below)
  --date YYYY-MM-DD       the release date used in the file name (default: today)
  --out FILE              write the release file here (default: docs/reviews/release-<date>.md)
  --no-write              print the result only, write no file
  --release-check TEXT    a line saying how release-check.sh went, copied into the release file
  --json                  print the result as JSON instead of plain lines

Exit code: 0 when every ticket in the release is ready, 1 when the release is refused, 2 on bad usage or a
tickets file that cannot be read.

What "ready" means, per ticket in the release:
  - its check task (the follow-up validation sub-task; GYM-<n>.1 in the current ticket format, the skill:qa
    sub-task in older tickets) exists and its box is ticked in the tickets file, and
  - its function review sub-task (GYM-<n>.2 in the current ticket format) is ticked, when the ticket has one.
    Older tickets keep their function review as a section with no sub-task; for those the check task covers it.
A ticket with no check task at all is refused too ("missing"), as GYM-80 says.

Scope (what an "MVP ticket" is): every ticket in the tickets file except
  - the process tickets GYM-80 names as outside the rule (GYM-00, 23, 24, 30, 31, 32, 37),
  - Layer 5 (Future) tickets,
  - tickets whose title or layer line says they come after the MVP ("after the MVP", "built last", "done later").
Every left-out ticket is listed in the release file with its reason, so the scope can be checked.

This script never changes the tickets file. Ticking a box is a person's job, after the validation run.
Standard library only.
"""
import argparse
import datetime
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))

# Process tickets that are not app functions (GYM-80, Build section).
PROCESS_TICKETS = {"GYM-00", "GYM-23", "GYM-24", "GYM-30", "GYM-31", "GYM-32", "GYM-37"}
LATER_WORDS = re.compile(r"after the MVP|built last|done later", re.I)

TICKET_HEAD = re.compile(r"(?m)^## (GYM-\d+[A-Za-z]?)\b[ \t]*(.*)$")
SUBTASK = re.compile(r"(?m)^[ \t]*- \[([ xX])\] (?:\*\*)?(GYM-\d+[A-Za-z]?\.\d+[a-z]?)(?:\*\*)?[:.]?[ \t]*(.*)$")
LAYER = re.compile(r"(?m)^\*\*Layer:\*\*[ \t]*(.*)$")
CHECK_WORDS = re.compile(r"skill:qa|follow-up validation", re.I)
REVIEW_START = re.compile(r"function review", re.I)
LEADING_TAG = re.compile(r"^(?:`?skill:[\w-]+`?[:.]?\s*)+", re.I)


def is_review(sub):
    """A function review sub-task names itself first: "Function review: ..." (after any skill tag)."""
    return bool(REVIEW_START.match(LEADING_TAG.sub("", sub["text"])))


def is_check(sub):
    """A check task is a skill:qa or follow-up validation sub-task. "Function review and follow-up validation"
    (older tickets) is both; a plain function review is not a check task."""
    if not CHECK_WORDS.search(sub["text"]):
        return False
    return not is_review(sub) or bool(re.search(r"follow-up validation", sub["text"], re.I))


def parse_tickets(text):
    """Return the tickets in file order: id, title, layer, and their own sub-tasks (id, done, text)."""
    heads = list(TICKET_HEAD.finditer(text))
    tickets = []
    for i, m in enumerate(heads):
        tid, title = m.group(1), m.group(2).strip()
        body = text[m.end():heads[i + 1].start() if i + 1 < len(heads) else len(text)]
        layer_m = LAYER.search(body)
        subs = []
        for s in SUBTASK.finditer(body):
            sid = s.group(2)
            if sid.split(".")[0] != tid:
                continue  # a sub-task of another ticket quoted in this one
            subs.append({"id": sid, "done": s.group(1) in "xX", "text": s.group(3).strip()})
        tickets.append({"id": tid, "title": title, "layer": layer_m.group(1).strip() if layer_m else "", "subtasks": subs})
    return tickets


def find_check_task(ticket):
    """The follow-up validation sub-task (the last one, if a ticket has more than one); else GYM-<n>.1 when that is
    a check task (the current ticket format); else the last skill:qa sub-task."""
    subs = ticket["subtasks"]
    checks = [s for s in subs if is_check(s)]
    followups = [s for s in checks if re.search(r"follow-up validation", s["text"], re.I)]
    if followups:
        return followups[-1]
    first = next((s for s in checks if s["id"] == ticket["id"] + ".1"), None)
    if first:
        return first
    return checks[-1] if checks else None


def find_function_review(ticket):
    """The function review sub-task: GYM-<n>.2 when it is one, else any sub-task named Function review."""
    subs = ticket["subtasks"]
    second = next((s for s in subs if s["id"] == ticket["id"] + ".2"), None)
    if second and is_review(second):
        return second
    return next((s for s in subs if is_review(s)), None)


def scope_reason(ticket):
    """Why a ticket is outside the MVP release, or None when it is in."""
    if ticket["id"] in PROCESS_TICKETS:
        return "process ticket (outside the rule, GYM-80)"
    if ticket["layer"].startswith("5"):
        return "Layer 5 (Future)"
    words = LATER_WORDS.search(ticket["title"]) or LATER_WORDS.search(ticket["layer"])
    if words:
        return 'marked "' + words.group(0) + '"'
    return None


def validation_reports(repo, ticket_id):
    """Reports in docs/validation for this ticket, with who wrote them and when (from git, when available)."""
    folder = os.path.join(repo, "docs", "validation")
    if not os.path.isdir(folder):
        return []
    rx = re.compile(re.escape(ticket_id) + r"(?:[.\-_].*)?\.md$")
    out = []
    for name in sorted(os.listdir(folder)):
        if not rx.match(name):
            continue
        rel = "docs/validation/" + name
        who, when = "", ""
        try:
            line = subprocess.run(["git", "-C", repo, "log", "-1", "--format=%an|%ad", "--date=short", "--", rel],
                                  capture_output=True, text=True, timeout=20).stdout.strip()
            if "|" in line:
                who, when = line.split("|", 1)
        except (OSError, subprocess.SubprocessError):
            pass
        out.append({"path": rel, "by": who, "date": when})
    return out


def evaluate(tickets, only=None, repo=REPO):
    """Sort tickets into ready, blocked and left out. `only` is a set of ticket ids or None for the MVP scope."""
    known = {t["id"] for t in tickets}
    result = {"ready": [], "blocked": [], "excluded": [], "unknown": sorted(only - known) if only else []}
    for t in tickets:
        if only is not None:
            if t["id"] not in only:
                continue
        else:
            reason = scope_reason(t)
            if reason:
                result["excluded"].append({"id": t["id"], "title": t["title"], "reason": reason})
                continue
        check = find_check_task(t)
        review = find_function_review(t)
        problems = []
        if check is None:
            problems.append("check task missing")
        elif not check["done"]:
            problems.append("check task " + check["id"] + " open")
        if review is not None and not review["done"] and review is not check:
            problems.append("function review " + review["id"] + " open")
        entry = {
            "id": t["id"],
            "title": t["title"],
            "check": check["id"] if check else None,
            "check_done": bool(check and check["done"]),
            "review": review["id"] if review else None,
            "review_done": bool(review and review["done"]),
            "problems": problems,
        }
        if problems:
            result["blocked"].append(entry)
        else:
            entry["reports"] = validation_reports(repo, t["id"])
            result["ready"].append(entry)
    return result


def git_head(repo):
    try:
        return subprocess.run(["git", "-C", repo, "rev-parse", "--short", "HEAD"], capture_output=True, text=True,
                              timeout=20).stdout.strip() or "unknown"
    except (OSError, subprocess.SubprocessError):
        return "unknown"


def cell(text):
    return str(text).replace("|", "/").replace("\n", " ")


def render_release_file(result, date, commit, tickets_path, release_check, only):
    refused = bool(result["blocked"] or result["unknown"])
    lines = ["# Release " + date, ""]
    lines.append("**Result:** " + ("REFUSED. Nothing in this release goes to production until every ticket below is ready."
                                    if refused else "READY. Every ticket in the release has its check task and function review done."))
    lines.append("")
    lines.append("- Written by `scripts/release/release_gate.py` (GYM-80.1) on " + date + " from commit `" + commit + "`.")
    lines.append("- Tickets read from `" + tickets_path + "`.")
    lines.append("- Release scope: " + ("only " + ", ".join(sorted(only)) if only is not None else
                                         "every MVP ticket (all tickets except the left-out list at the end)") + ".")
    lines.append("- Tickets in the release: " + str(len(result["ready"]) + len(result["blocked"])) + "; ready "
                 + str(len(result["ready"])) + "; not ready " + str(len(result["blocked"])) + ".")
    lines.append("- Release check (`scripts/release/release-check.sh`): " + (release_check or "not run with this step") + ".")
    lines.append("")
    if result["unknown"]:
        lines += ["## Tickets asked for that are not in the tickets file", ""]
        lines += ["- " + u for u in result["unknown"]]
        lines.append("")
    if result["blocked"]:
        lines += ["## Not ready (the release is stopped by these)", "",
                  "| Ticket | Title | Check task | Function review | Why |", "|---|---|---|---|---|"]
        for b in result["blocked"]:
            lines.append("| " + " | ".join([
                b["id"], cell(b["title"]),
                (b["check"] + (" done" if b["check_done"] else " open")) if b["check"] else "missing",
                (b["review"] + (" done" if b["review_done"] else " open")) if b["review"] else "none (older format)",
                cell("; ".join(b["problems"])),
            ]) + " |")
        lines.append("")
    lines += ["## Ready", ""]
    if result["ready"]:
        lines += ["| Ticket | Title | Check task | Function review | Validation report (who, when) |", "|---|---|---|---|---|"]
        for r in result["ready"]:
            reports = "; ".join(rep["path"] + (" (" + rep["by"] + ", " + rep["date"] + ")" if rep["by"] else "")
                                for rep in r["reports"]) or "no report in docs/validation"
            lines.append("| " + " | ".join([
                r["id"], cell(r["title"]), r["check"] + " done",
                (r["review"] + " done") if r["review"] else "none (older format)", cell(reports),
            ]) + " |")
    else:
        lines.append("None yet.")
    lines.append("")
    lines += ["## Production recheck (GYM-80.3)", "",
              "Not done yet. After the release is live, each function above is checked once more in the live app and "
              "the result is added here.", ""]
    if result["excluded"]:
        lines += ["## Left out of the MVP release", "", "| Ticket | Title | Reason |", "|---|---|---|"]
        for e in result["excluded"]:
            lines.append("| " + e["id"] + " | " + cell(e["title"]) + " | " + e["reason"] + " |")
        lines.append("")
    return "\n".join(lines)


def print_summary(result):
    if result["unknown"]:
        print("Not in the tickets file: " + ", ".join(result["unknown"]))
    for b in result["blocked"]:
        print("NOT READY " + b["id"] + " " + b["title"] + ": " + "; ".join(b["problems"]))
    total = len(result["ready"]) + len(result["blocked"])
    print("release gate: " + str(total) + " tickets in the release, " + str(len(result["ready"])) + " ready, "
          + str(len(result["blocked"])) + " not ready, " + str(len(result["excluded"])) + " left out of scope")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Release gate (GYM-80.1)", add_help=True)
    ap.add_argument("--tickets", default=os.path.join(REPO, "frontend-tickets.md"))
    ap.add_argument("--only", default=None)
    ap.add_argument("--date", default=None)
    ap.add_argument("--out", default=None)
    ap.add_argument("--no-write", action="store_true")
    ap.add_argument("--release-check", default=None)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--repo", default=REPO, help=argparse.SUPPRESS)
    args = ap.parse_args(argv)

    date = args.date or datetime.date.today().isoformat()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        print("bad --date, want YYYY-MM-DD: " + date, file=sys.stderr)
        return 2
    try:
        with open(args.tickets, encoding="utf-8") as fh:
            text = fh.read()
    except OSError as err:
        print("cannot read the tickets file: " + str(err), file=sys.stderr)
        return 2
    tickets = parse_tickets(text)
    if not tickets:
        print("no tickets found in " + args.tickets, file=sys.stderr)
        return 2
    only = None
    if args.only is not None:
        only = {x.strip().upper() for x in args.only.split(",") if x.strip()}
        if not only:
            print("--only is empty", file=sys.stderr)
            return 2

    result = evaluate(tickets, only, args.repo)
    refused = bool(result["blocked"] or result["unknown"])
    if args.json:
        print(json.dumps({"refused": refused, **result}, indent=1))
    else:
        print_summary(result)

    if not args.no_write:
        out = args.out or os.path.join(args.repo, "docs", "reviews", "release-" + date + ".md")
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        rel_tickets = os.path.relpath(os.path.abspath(args.tickets), args.repo)
        body = render_release_file(result, date, git_head(args.repo), rel_tickets, args.release_check, only)
        with open(out, "w", encoding="utf-8") as fh:
            fh.write(body)
        if not args.json:
            print("wrote " + os.path.relpath(os.path.abspath(out), os.getcwd()))
    if refused and not args.json:
        sys.stdout.flush()
        print("RELEASE REFUSED: tick the check task and function review of each ticket above only after its "
              "validation run passes, then run the release step again.", file=sys.stderr)
    return 1 if refused else 0


if __name__ == "__main__":
    sys.exit(main())
