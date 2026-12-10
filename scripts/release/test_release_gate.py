#!/usr/bin/env python3
"""Tests for the release gate (GYM-80.1). Run: python3 -I scripts/release/test_release_gate.py

Each test writes a small tickets file in a temp folder and runs the gate on it, so the real frontend-tickets.md is
never read or changed (one last test reads the real file, without writing anything, to prove it still parses).
Standard library only.
"""
import contextlib
import io
import os
import re
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True  # no __pycache__ next to the scripts
import release_gate as gate  # noqa: E402

REPO = os.path.dirname(os.path.dirname(HERE))


def new_ticket(n, title, check="[ ]", review="[ ]", layer="2 (Train and track)"):
    """A ticket in the current format: .1 the follow-up validation, .2 the function review."""
    return f"""## GYM-{n} {title}
**Layer:** {layer}
**Function review** (each is checked before release, per GYM-80)
- It works.
**Acceptance**
- [x] Some acceptance box that the gate must ignore.
- [ ] Nothing in this ticket ships to production until GYM-{n}.1 has passed.
**Skill tasks**
- {check} GYM-{n}.1 skill:qa: Follow-up validation: on phone, tablet and web, check it 10 times.
- {review} GYM-{n}.2 Function review: go through each function review line above and record the result.
---
"""


def old_ticket(n, title, qa="[ ]", layer="1 (Browse and play)"):
    """An older ticket: build sub-tasks first, the skill:qa follow-up last, no function review sub-task."""
    return f"""## GYM-{n} {title}
**Layer:** {layer}
**Skill tasks** (each becomes its own issue)
- [x] GYM-{n}.1 `skill:expo-app` Build the screen
- [ ] GYM-{n}.2 `skill:postgres` Save it
- {qa} GYM-{n}.3 `skill:qa` Follow-up validation: check every line of the function review on phone, tablet and web
"""


class GateCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = self.tmp.name
        os.makedirs(os.path.join(self.dir, "docs", "validation"))

    def tearDown(self):
        self.tmp.cleanup()

    def run_gate(self, text, *args):
        path = os.path.join(self.dir, "frontend-tickets.md")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write("# Tickets\n\n## Build order at a glance\n- not a ticket\n\n" + text)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = gate.main(["--tickets", path, "--repo", self.dir, "--date", "2026-12-09", *args])
        return code, out.getvalue(), err.getvalue()

    def release_file(self):
        with open(os.path.join(self.dir, "docs", "reviews", "release-2026-12-09.md"), encoding="utf-8") as fh:
            return fh.read()


class TestRefusal(GateCase):
    def test_open_check_task_refuses_and_names_it(self):
        code, out, err = self.run_gate(new_ticket(301, "Ready one", "[x]", "[x]") + new_ticket(302, "Open check", "[ ]", "[x]"))
        self.assertEqual(code, 1)
        self.assertIn("NOT READY GYM-302 Open check: check task GYM-302.1 open", out)
        self.assertNotIn("NOT READY GYM-301", out)
        self.assertIn("RELEASE REFUSED", err)

    def test_open_function_review_refuses_and_names_it(self):
        code, out, _ = self.run_gate(new_ticket(303, "Open review", "[x]", "[ ]"))
        self.assertEqual(code, 1)
        self.assertIn("function review GYM-303.2 open", out)
        self.assertNotIn("check task GYM-303.1 open", out)

    def test_both_open_lists_both(self):
        code, out, _ = self.run_gate(new_ticket(304, "Both open"))
        self.assertEqual(code, 1)
        self.assertIn("check task GYM-304.1 open; function review GYM-304.2 open", out)

    def test_every_open_ticket_is_listed(self):
        text = "".join(new_ticket(n, f"T{n}") for n in range(310, 315))
        code, out, _ = self.run_gate(text)
        self.assertEqual(code, 1)
        self.assertEqual(len(re.findall(r"^NOT READY ", out, re.M)), 5)
        self.assertIn("5 tickets in the release, 0 ready, 5 not ready", out)

    def test_missing_check_task_refuses(self):
        text = "## GYM-320 No check\n**Layer:** 2 (Train and track)\n- [x] GYM-320.1 `skill:expo-app` Build it\n"
        code, out, _ = self.run_gate(text)
        self.assertEqual(code, 1)
        self.assertIn("NOT READY GYM-320 No check: check task missing", out)

    def test_old_format_uses_the_qa_follow_up(self):
        code, out, _ = self.run_gate(old_ticket(330, "Old open"))
        self.assertEqual(code, 1)
        self.assertIn("check task GYM-330.3 open", out)
        # The build sub-task .2 is open but is neither the check task nor a function review.
        self.assertNotIn("GYM-330.2", out)

    def test_old_format_ticked_follow_up_passes(self):
        code, out, _ = self.run_gate(old_ticket(331, "Old done", "[x]"))
        self.assertEqual(code, 0, out)

    def test_follow_up_that_mentions_function_review_is_still_the_check_task(self):
        # "check every line of the function review" must not turn the check task into a function review.
        code, out, _ = self.run_gate(old_ticket(332, "Wording", "[x]"), "--json", "--no-write")
        self.assertEqual(code, 0, out)
        self.assertIn('"review": null', out)

    def test_combined_function_review_and_follow_up_listed_once(self):
        text = ("## GYM-340 Combined\n**Layer:** 2 (Train and track)\n- [x] GYM-340.1 `skill:expo-app` Build\n"
                "- [ ] GYM-340.7 `skill:qa` Function review and follow-up validation: list every control\n")
        code, out, _ = self.run_gate(text)
        self.assertEqual(code, 1)
        self.assertIn("NOT READY GYM-340 Combined: check task GYM-340.7 open\n", out)

    def test_bold_ids_and_capital_x_count_as_ticked(self):
        text = new_ticket(350, "Bold", "[X]", "[x]").replace("GYM-350.1 ", "**GYM-350.1** ")
        code, out, _ = self.run_gate(text)
        self.assertEqual(code, 0, out)

    def test_subtask_of_another_ticket_quoted_inside_is_ignored(self):
        text = new_ticket(360, "Quoter", "[x]", "[x]").replace(
            "**Acceptance**", "**Acceptance**\n- [ ] GYM-999.1 skill:qa: Follow-up validation quoted from elsewhere")
        code, out, _ = self.run_gate(text)
        self.assertEqual(code, 0, out)


class TestScope(GateCase):
    def test_process_future_and_after_mvp_tickets_are_left_out(self):
        text = (new_ticket(30, "Update Claude") + new_ticket(401, "Future thing", layer="5 (Future)")
                + new_ticket(402, "Thumbs close fully (after the MVP)") + new_ticket(403, "Cardio", layer="4 (Social and AI), built last")
                + new_ticket(404, "In scope", "[x]", "[x]"))
        code, out, _ = self.run_gate(text)
        self.assertEqual(code, 0, out)
        self.assertIn("1 tickets in the release, 1 ready, 0 not ready, 4 left out of scope", out)
        body = self.release_file()
        for tid, reason in (("GYM-30", "process ticket"), ("GYM-401", "Layer 5 (Future)"),
                            ("GYM-402", 'marked "after the MVP"'), ("GYM-403", 'marked "built last"')):
            self.assertRegex(body, re.escape("| " + tid + " |") + r".*" + re.escape(reason))

    def test_only_limits_the_release(self):
        text = new_ticket(410, "Picked", "[x]", "[x]") + new_ticket(411, "Not picked")
        code, out, _ = self.run_gate(text, "--only", "gym-410")
        self.assertEqual(code, 0, out)
        self.assertNotIn("GYM-411", out)

    def test_only_with_unknown_ticket_refuses(self):
        code, out, _ = self.run_gate(new_ticket(420, "Here", "[x]", "[x]"), "--only", "GYM-420,GYM-421")
        self.assertEqual(code, 1)
        self.assertIn("Not in the tickets file: GYM-421", out)


class TestReleaseFile(GateCase):
    def test_refused_release_file(self):
        code, _, _ = self.run_gate(new_ticket(501, "Ready", "[x]", "[x]") + new_ticket(502, "Blocked", "[ ]", "[x]"),
                                   "--release-check", "PASSED (web: switch off and ship mode)")
        self.assertEqual(code, 1)
        body = self.release_file()
        self.assertTrue(body.startswith("# Release 2026-12-09\n"))
        self.assertIn("**Result:** REFUSED", body)
        self.assertIn("| GYM-502 | Blocked | GYM-502.1 open | GYM-502.2 done | check task GYM-502.1 open |", body)
        self.assertIn("| GYM-501 | Ready | GYM-501.1 done | GYM-501.2 done |", body)
        self.assertIn("Release check (`scripts/release/release-check.sh`): PASSED (web: switch off and ship mode).", body)
        self.assertIn("## Production recheck (GYM-80.3)", body)

    def test_ready_release_file_names_the_validation_report(self):
        with open(os.path.join(self.dir, "docs", "validation", "GYM-601.1-run.md"), "w") as fh:
            fh.write("report")
        code, _, _ = self.run_gate(new_ticket(601, "Validated", "[x]", "[x]") + new_ticket(602, "No report", "[x]", "[x]"))
        self.assertEqual(code, 0)
        body = self.release_file()
        self.assertIn("**Result:** READY", body)
        self.assertIn("docs/validation/GYM-601.1-run.md", body)
        self.assertRegex(body, r"\| GYM-602 \|.*no report in docs/validation")
        # GYM-601's report must not be credited to a ticket whose number only starts the same way.
        self.assertNotRegex(body, r"\| GYM-60 \|")

    def test_no_write_writes_nothing(self):
        self.run_gate(new_ticket(701, "X"), "--no-write")
        self.assertFalse(os.path.exists(os.path.join(self.dir, "docs", "reviews")))

    def test_out_path(self):
        out = os.path.join(self.dir, "elsewhere", "r.md")
        self.run_gate(new_ticket(702, "X", "[x]", "[x]"), "--out", out)
        self.assertTrue(os.path.isfile(out))

    def test_house_style(self):
        self.run_gate(new_ticket(703, "X") + new_ticket(704, "Y", layer="5 (Future)"))
        body = self.release_file()
        for bad in (chr(0xA7), chr(0x2013), chr(0x2014)):  # section symbol, en and em dash
            self.assertNotIn(bad, body)

    def test_tickets_file_is_never_changed(self):
        text = new_ticket(705, "X")
        self.run_gate(text)
        with open(os.path.join(self.dir, "frontend-tickets.md"), encoding="utf-8") as fh:
            self.assertTrue(fh.read().endswith(text))


class TestUsage(GateCase):
    def test_bad_date(self):
        code, _, err = self.run_gate(new_ticket(801, "X"), "--date", "9 Dec")
        self.assertEqual(code, 2)
        self.assertIn("bad --date", err)

    def test_missing_file(self):
        err = io.StringIO()
        with contextlib.redirect_stderr(err), contextlib.redirect_stdout(io.StringIO()):
            code = gate.main(["--tickets", os.path.join(self.dir, "nope.md"), "--repo", self.dir, "--no-write"])
        self.assertEqual(code, 2)

    def test_file_with_no_tickets(self):
        code, _, err = self.run_gate("", "--no-write")
        self.assertEqual(code, 2)
        self.assertIn("no tickets found", err)


class TestReleaseScripts(unittest.TestCase):
    """The shell side of the release step, without any build: bad options stop before anything heavy runs."""

    def run_sh(self, script, *args):
        import subprocess
        return subprocess.run(["bash", os.path.join(HERE, script), *args], capture_output=True, text=True, timeout=60)

    def test_release_check_refuses_an_unknown_mode(self):
        r = self.run_sh("release-check.sh", "--mode", "staging")
        self.assertEqual(r.returncode, 2)
        self.assertIn("unknown mode staging", r.stderr)

    def test_release_check_help_lists_the_modes(self):
        r = self.run_sh("release-check.sh", "--help")
        self.assertEqual(r.returncode, 0)
        for word in ("ship", "EXPO_PUBLIC_USE_SERVER=1", "EXPO_PUBLIC_MODEL_SOURCE=storage", "--native"):
            self.assertIn(word, r.stdout)

    def test_release_step_stops_at_the_gate_before_any_build(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "release.md")
            # A ticket that is not in the tickets file always refuses, so the gate stops and no export may start.
            r = self.run_sh("release.sh", "--only", "GYM-99999", "--out", out, "--date", "2026-12-09")
            self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
            self.assertNotIn("== release check", r.stdout)
            with open(out, encoding="utf-8") as fh:
                body = fh.read()
            self.assertIn("**Result:** REFUSED", body)
            self.assertIn("not run, the release gate refused the release first", body)

    def test_release_step_refuses_unknown_options(self):
        self.assertEqual(self.run_sh("release.sh", "--push").returncode, 2)


class TestRealTicketsFile(unittest.TestCase):
    def test_real_file_parses_and_every_mvp_ticket_has_a_check_task(self):
        with open(os.path.join(REPO, "frontend-tickets.md"), encoding="utf-8") as fh:
            tickets = gate.parse_tickets(fh.read())
        self.assertGreater(len(tickets), 100)
        result = gate.evaluate(tickets, None, REPO)
        missing = [b["id"] for b in result["blocked"] if "check task missing" in b["problems"]]
        self.assertEqual(missing, [], "MVP tickets with no check task (GYM-80 says every ticket ends with one)")
        self.assertIn("GYM-30", [e["id"] for e in result["excluded"]])


if __name__ == "__main__":
    unittest.main(verbosity=1)
