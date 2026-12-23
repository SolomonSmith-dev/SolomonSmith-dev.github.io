"""Tests for scripts/check_featured.py.

Run from the repository root: python3 -m unittest discover -s tests -v

Every test builds throwaway git repos in a temp dir. None touch the real repos.
"""

import contextlib
import io
import json
import re
import subprocess
import tempfile
import unittest
from pathlib import Path

from scripts import check_featured

ROOT = Path(__file__).resolve().parent.parent


def git(repo, *args):
    subprocess.run(
        ["git", "-c", "user.name=t", "-c", "user.email=t@example.com",
         "-c", "commit.gpgsign=false", *args],
        cwd=str(repo), check=True, capture_output=True)


def make_repo(root, name, files, branch="main"):
    repo = Path(root) / name
    repo.mkdir(parents=True)
    git(repo, "init", "-q", "-b", branch)
    for rel, text in files.items():
        path = repo / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
    git(repo, "add", "-A")
    git(repo, "commit", "-q", "-m", "init")
    return repo


def row(**over):
    base = {
        "id": "demo.count", "name": "Demo", "url": "", "value": "3",
        "label": "things", "kind": "derived", "repo": "demo", "ref": "main",
        "rederive": 'git show "$CLAIM_REF":data.txt | wc -l | tr -d " "',
        "public_source": "https://example.test/demo", "evidence": "",
    }
    base.update(over)
    return base


class CheckFeaturedBase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = Path(self._tmp.name)
        make_repo(self.tmp / "repos", "demo", {"data.txt": "a\nb\nc\n"})

    def write_data(self, rows, raw=None):
        path = self.tmp / "featured.json"
        path.write_text(raw if raw is not None
                        else json.dumps({"version": 1, "projects": rows}))
        return path

    def run_check(self, rows, *extra, raw=None):
        data = self.write_data(rows, raw)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = check_featured.main(
                ["--data", str(data), "--repo-root", str(self.tmp / "repos"), *extra])
        return code, out.getvalue(), err.getvalue()


class StatusTests(CheckFeaturedBase):
    def test_verified_exit_0_and_prints_sha(self):
        code, out, _ = self.run_check([row()])
        self.assertEqual(code, 0)
        self.assertIn("verified", out)
        sha = subprocess.run(["git", "rev-parse", "--short", "main"],
                             cwd=str(self.tmp / "repos" / "demo"),
                             capture_output=True, text=True).stdout.strip()
        self.assertIn(sha, out)

    def test_drift_exit_1(self):
        code, out, _ = self.run_check([row(value="4")])
        self.assertEqual(code, 1)
        self.assertIn("drift", out)

    def test_missing_repo_is_error(self):
        code, out, _ = self.run_check([row(repo="nope")])
        self.assertEqual(code, 1)
        self.assertIn("error", out)

    def test_missing_ref_is_error(self):
        code, out, _ = self.run_check([row(ref="no-such-ref")])
        self.assertEqual(code, 1)
        self.assertIn("error", out)

    def test_nonzero_command_is_error(self):
        code, out, _ = self.run_check([row(rederive="echo 3; exit 7")])
        self.assertEqual(code, 1)
        self.assertIn("error", out)

    def test_empty_output_is_error(self):
        code, out, _ = self.run_check([row(rederive="true")])
        self.assertEqual(code, 1)
        self.assertIn("error", out)

    def test_timeout_is_error(self):
        code, out, _ = self.run_check([row(rederive="sleep 5; echo 3")],
                                      "--timeout", "1")
        self.assertEqual(code, 1)
        self.assertIn("timeout", out)

    def test_manual_does_not_fail(self):
        manual = row(id="demo.manual", kind="manual", rederive="", repo="",
                     ref="", value="1,653", evidence="Production coverage data.")
        code, out, _ = self.run_check([manual])
        self.assertEqual(code, 0)
        self.assertIn("manual", out)

    def test_last_nonempty_line_is_the_value(self):
        code, _, _ = self.run_check([row(rederive="echo noise; echo 3; echo")])
        self.assertEqual(code, 0)


class NormalizeTests(CheckFeaturedBase):
    def test_commas_and_whitespace_normalized(self):
        self.assertTrue(check_featured.same(" 1,653 ", "1653"))

    def test_numeric_compare(self):
        self.assertTrue(check_featured.same("0.9943", "0.99430"))
        self.assertFalse(check_featured.same("0.9943", "0.9942"))

    def test_non_numbers_compare_as_strings(self):
        self.assertTrue(check_featured.same("v1", " v1 "))
        self.assertFalse(check_featured.same("v1", "v2"))

    def test_end_to_end_comma_value(self):
        code, _, _ = self.run_check([row(value="3.0")])
        self.assertEqual(code, 0)


class MalformedTests(CheckFeaturedBase):
    def test_bad_json_exit_2(self):
        code, _, err = self.run_check([], raw="{not json")
        self.assertEqual(code, 2)
        self.assertTrue(err)

    def test_missing_file_exit_2(self):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = check_featured.main(["--data", str(self.tmp / "absent.json")])
        self.assertEqual(code, 2)

    def test_missing_field_exit_2(self):
        bad = row()
        del bad["label"]
        self.assertEqual(self.run_check([bad])[0], 2)

    def test_duplicate_id_exit_2(self):
        self.assertEqual(self.run_check([row(), row()])[0], 2)

    def test_unknown_kind_exit_2(self):
        self.assertEqual(self.run_check([row(kind="guess")])[0], 2)

    def test_manual_with_command_exit_2(self):
        bad = row(kind="manual", evidence="ok")
        self.assertEqual(self.run_check([bad])[0], 2)

    def test_manual_without_evidence_exit_2(self):
        bad = row(kind="manual", rederive="", evidence="")
        self.assertEqual(self.run_check([bad])[0], 2)

    def test_derived_without_command_exit_2(self):
        self.assertEqual(self.run_check([row(rederive="")])[0], 2)

    def test_private_derived_without_evidence_exit_2(self):
        # No public source means the page shows the evidence sentence, so it must exist.
        self.assertEqual(self.run_check([row(public_source="")])[0], 2)

    def test_private_derived_with_evidence_is_checked(self):
        ok = row(public_source="", evidence="Private repo, not yet published.")
        self.assertEqual(self.run_check([ok])[0], 0)

    def test_projects_not_a_list_exit_2(self):
        raw = json.dumps({"version": 1, "projects": {}})
        self.assertEqual(self.run_check([], raw=raw)[0], 2)


SITE = [{"file": "page.md", "regex": r"(\d+) tests"}]


class OnSiteTests(CheckFeaturedBase):
    def check_page(self, text, **over):
        site = self.tmp / "site"
        site.mkdir()
        if text is not None:
            (site / "page.md").write_text(text)
        over.setdefault("on_site", SITE)
        return self.run_check([row(**over)], "--site-root", str(site))

    def test_on_site_match_is_verified(self):
        code, out, _ = self.check_page("3 tests")
        self.assertEqual(code, 0)
        self.assertIn("verified", out)

    def test_on_site_wrong_number_is_drift(self):
        code, out, _ = self.check_page("2 tests")
        self.assertEqual(code, 1)
        self.assertIn("drift", out)
        self.assertIn("page.md says 2", out)

    def test_on_site_second_stale_mention_fails(self):
        code, out, _ = self.check_page("3 tests. Later: 2 tests")
        self.assertEqual(code, 1)
        self.assertIn("page.md says 2", out)

    def test_on_site_no_match_fails(self):
        code, out, _ = self.check_page("no number")
        self.assertEqual(code, 1)
        self.assertIn("page.md", out)

    def test_on_site_missing_file_fails(self):
        code, out, _ = self.check_page(None)
        self.assertEqual(code, 1)
        self.assertIn("page.md", out)

    def test_on_site_regex_without_one_group_exit_2(self):
        for i, regex in enumerate((r"\d+ tests", r"(\d+) (tests)", r"(\d+")):
            with self.subTest(regex=regex):
                bad = [{"file": "page.md", "regex": regex}]
                self.assertEqual(self.run_check([row(on_site=bad)])[0], 2)

    def test_public_only_skips_private_rows(self):
        private = row(id="demo.private", repo="absent", public_source="",
                      evidence="Private repo.")
        code, out, _ = self.run_check([row(), private], "--public-only")
        self.assertEqual(code, 0)
        self.assertIn("1 skipped", out)


class FloorTests(CheckFeaturedBase):
    """A value such as "3+" is a floor. The demo source count is 3."""

    SITE = [{"file": "page.md", "regex": r"(\d+\+?) tests"}]
    check_page = OnSiteTests.check_page

    def floor(self, value, text):
        return self.check_page(text, value=value, on_site=self.SITE)

    def test_source_at_the_floor_is_verified(self):
        self.assertEqual(self.floor("3+", "3+ tests")[0], 0)

    def test_source_above_the_floor_is_verified(self):
        self.assertEqual(self.floor("2+", "2+ tests")[0], 0)

    def test_source_below_the_floor_is_drift(self):
        code, out, _ = self.floor("4+", "4+ tests")
        self.assertEqual(code, 1)
        self.assertIn("site says 4+, command printed 3", out)

    def test_page_must_state_the_floor_itself(self):
        for i, stated in enumerate(("618", "3", "2+")):
            with self.subTest(stated=stated):
                self.setUp()
                code, out, _ = self.floor("3+", "%s tests" % stated)
                self.assertEqual(code, 1)
                self.assertIn("page.md says %s" % stated, out)

    def from_source(self, command):
        """Run a "600+" row whose source command is `command`."""
        return self.check_page("600+ tests", value="600+", on_site=self.SITE,
                               rederive=command)

    def test_source_599_fails_and_600_passes(self):
        for command, expected in (("echo 599", 1), ("echo 600", 0)):
            with self.subTest(command=command):
                self.setUp()
                self.assertEqual(self.from_source(command)[0], expected)

    def test_non_numeric_or_empty_source_fails(self):
        for command, status in (("echo many", "drift"), ("echo 600+", "drift"),
                                ("echo", "error"), ("true", "error")):
            with self.subTest(command=command):
                self.setUp()
                code, out, _ = self.from_source(command)
                self.assertEqual(code, 1)
                self.assertTrue(out.startswith(status), out)

    def test_exact_count_beside_the_floor_is_flagged(self):
        data = json.loads((ROOT / "src" / "data" / "featured.json").read_text())
        floor = next(r for r in data["projects"] if r["id"] == "arda.tests_floor")
        regex = next(e["regex"] for e in floor["on_site"]
                     if e["file"] == "src/content/about.md")
        code, out, _ = self.check_page(
            "600+ tests pass. Later: 618 tests pass.", value="600+",
            rederive="echo 631", on_site=[{"file": "page.md", "regex": regex}])
        self.assertEqual(code, 1)
        self.assertIn("page.md says 618, row value is 600+", out)


class JsonOutputTests(CheckFeaturedBase):
    def test_json_shape(self):
        manual = row(id="demo.manual", kind="manual", rederive="", repo="",
                     ref="", evidence="Private data.")
        code, out, _ = self.run_check([row(), row(id="demo.bad", value="9"), manual],
                                      "--json")
        self.assertEqual(code, 1)
        doc = json.loads(out)
        self.assertEqual(doc["ok"], False)
        self.assertEqual(doc["summary"],
                         {"verified": 1, "drift": 1, "error": 0, "manual": 1})
        by_id = {r["id"]: r for r in doc["results"]}
        self.assertEqual(by_id["demo.count"]["status"], "verified")
        self.assertEqual(by_id["demo.count"]["actual"], "3")
        self.assertTrue(by_id["demo.count"]["sha"])
        self.assertEqual(by_id["demo.bad"]["status"], "drift")
        self.assertEqual(by_id["demo.manual"]["status"], "manual")


class RealDataSchemaTests(unittest.TestCase):
    def test_real_data_file_is_valid(self):
        data = json.loads((ROOT / "src" / "data" / "featured.json").read_text())
        rows = check_featured.validate(data)
        self.assertEqual([r["name"] for r in rows],
                         ["CourtRules", "ARDA", "ARDA", "ARDA", "ARDA", "ARDA",
                          "PhishGuard", "PhishGuard", "PhishGuard", "PhishGuard",
                          "SOC Triage AI", "SOC Triage AI", "SOC Triage AI",
                          "SOC Triage AI", "Recursive harness"])
        for r in rows:
            if r["kind"] == "manual":
                self.assertEqual(r["rederive"], "")
                self.assertTrue(r["evidence"])
            else:
                self.assertTrue(r["rederive"])


ARDA, SOC, PG = (
    "src/content/projects/arda.md", "src/content/projects/soc-triage-ai.md",
    "src/content/projects/phishguard.md")
ABOUT, RESUME, LLMS = ("src/content/about.md",
                       "src/content/resume/resume.json", "llms.txt")
TEST_WORDINGS = ("577 automated tests", "577 Python tests", "577 of 582 tests",
                 "577 of 582 pass offline", "577+ tests", "**577** tests",
                 "577-test suite", "577 passed")


def in_context(row_id, path, sentence):
    """Put a sentence where the pattern for this file expects to find it."""
    if path == LLMS:
        repo = "phishguard" if row_id.startswith("phishguard.") else "arda"
        return "- %s Source: https://github.com/SolomonSmith-dev/%s" % (sentence, repo)
    if path == RESUME and row_id == "arda.tests_floor":
        return ('"title": "ARDA, multi-agent service",\n"%s"\n'
                '"title": "SOC Triage AI, RAG alert triage",' % sentence)
    return sentence


# (row id, file, sentence, the number the pattern must read)
STALE = [("arda.tests_passed", ARDA, text, "577") for text in TEST_WORDINGS]
# A floor pattern reads the "+" too, so "577+" is not mistaken for "577".
STALE += [("arda.tests_floor", f, text, "577+" if "577+" in text else "577")
          for f in (ABOUT, RESUME, LLMS) for text in TEST_WORDINGS]
STALE += [("arda.tests_floor", f, "%s tests pass" % n, n)
          for f in (ABOUT, RESUME, LLMS) for n in ("618", "631", "700+")]
STALE += [("soc.tests", SOC, text.replace("577", "109"), "109")
          for text in TEST_WORDINGS]
STALE += [
    ("arda.tests_collected", ARDA, "608 passed, 13 skipped, 621 collected", "621"),
    ("soc.tests_offline", SOC, "109 pytest tests, 94 offline", "94"),
    ("soc.tests_offline", SOC, "109 offline tests", "109"),
    ("soc.tests_offline", SOC, "**94** offline", "94"),
]
STALE += [("phishguard.test_auc", f, text, "0.9940")
          for f in (PG, RESUME, LLMS)
          for text in ("test AUC 0.9940", "0.9940 test AUC", "AUC of 0.9940",
                       "0.9940 ROC AUC", "AUC: 0.9940")]
STALE += [("phishguard.tranco_fpr", f, text, "1.6%")
          for f in (PG, RESUME, LLMS)
          for text in ("1.6% FPR", "1.6% false positives", "FPR of 1.6%",
                       "false-positive rate of 1.6%", "false positive rate: 1.6%")]

# (row id, file, sentence about something else)
UNRELATED = [(row_id, f, text)
             for row_id, f in (("arda.tests_passed", ARDA),
                               ("arda.tests_floor", ABOUT),
                               ("arda.tests_floor", RESUME),
                               ("arda.tests_floor", LLMS))
             for text in ("0.9943 test AUC", "17 demo-mode safety tests",
                          "12 of 16 injections leak (mock)")]
UNRELATED += [
    ("arda.tests_floor", RESUME, '"title": "DocMind",\n"113 tests."'),
    ("arda.tests_floor", RESUME,
     '"title": "SOC Triage AI, RAG alert triage",\n"181 pytest tests"'),
    ("soc.tests", SOC, "0.9943 test AUC"),
    ("soc.tests", SOC, "an 11-document corpus (109 chunks)"),
    ("soc.tests", SOC, "163 offline tests"),
    ("soc.tests_offline", SOC, "6 in `tests/harness`, run offline"),
    ("arda.tests_collected", ARDA, "17 routes, 4 MCP tools"),
    ("phishguard.test_auc", PG, "an AUC above 0.99 on its own holdout"),
    ("phishguard.test_auc", PG, "the rerun rounds to 0.9942"),
    ("phishguard.test_auc", PG, "AP 0.9948, F1 0.9782"),
    ("phishguard.tranco_fpr", PG, "2.52% at 0.5, 0.90% at 0.9"),
    ("phishguard.tranco_fpr", PG, "`has_https` carried 47.6% of model gain"),
]
# Other projects' llms.txt lines end with their own source link.
UNRELATED += [
    (row_id, LLMS, "- x; 524 tests, AUC 0.5, 2% FPR. Source: "
                   "https://github.com/SolomonSmith-dev/agentic-engineering-os")
    for row_id in ("arda.tests_floor", "phishguard.test_auc",
                   "phishguard.tranco_fpr")]


# The two PhishGuard errors the page once had, and an old shell-list size.
STALE += [
    ("phishguard.has_https_gain", PG,
     "And even after those fixes, `has_https` carried 47.6% of model gain.", "47.6%"),
    ("phishguard.numeric_features", PG,
     "a probability from 47 numeric URL features plus the TLD", "47"),
    ("arda.allowlisted_commands", ARDA, "a list of 8 read-only commands", "8"),
]
UNRELATED += [
    ("phishguard.has_https_gain", PG,
     "v0.2 drops `has_https`, and tests enforce a 50% single-feature cap."),
    ("phishguard.has_https_gain", PG, "Top feature gain 27.16% (`subdomain_depth`)"),
]


class RealPatternTests(unittest.TestCase):
    """The patterns in featured.json, run against sentences."""

    def found(self, row_id, path, text):
        data = json.loads((ROOT / "src" / "data" / "featured.json").read_text())
        rows = {r["id"]: r for r in data["projects"]}
        self.assertIn(row_id, rows)
        entries = [e for e in rows[row_id]["on_site"] if e["file"] == path]
        self.assertTrue(entries, "%s has no pattern for %s" % (row_id, path))
        return [n for e in entries for n in re.findall(e["regex"], text)]

    def test_stale_wordings_are_caught(self):
        for row_id, path, sentence, number in STALE:
            with self.subTest(row=row_id, file=path, text=sentence):
                text = in_context(row_id, path, sentence)
                self.assertIn(number, self.found(row_id, path, text))

    def test_unrelated_sentences_are_not_matched(self):
        for row_id, path, sentence in UNRELATED:
            with self.subTest(row=row_id, file=path, text=sentence):
                self.assertEqual(self.found(row_id, path, sentence), [])

    def test_the_floor_wording_is_read_with_its_plus(self):
        for path, text in ((ABOUT, "ARDA's 600+ passing tests run"),
                           (RESUME, "so 600+ tests pass"),
                           (LLMS, "600+ tests pass offline")):
            with self.subTest(file=path):
                page = in_context("arda.tests_floor", path, text)
                self.assertEqual(
                    self.found("arda.tests_floor", path, page), ["600+"])

    def test_the_total_in_n_of_m_is_not_read_as_the_count(self):
        self.assertEqual(
            self.found("arda.tests_passed", ARDA, "618 of 631 tests pass"), ["618"])


if __name__ == "__main__":
    unittest.main()
