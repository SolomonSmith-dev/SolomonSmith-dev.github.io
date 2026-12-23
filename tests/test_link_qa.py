"""Tests for the Health check in docs/hire-ready/scripts/link_qa.py.

Run from the repository root: python3 -m unittest discover -s tests -v

No test touches the network: urlopen is replaced by a fake public web.
"""

import contextlib
import importlib.util
import io
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "docs" / "hire-ready" / "scripts" / "link_qa.py"
AUDIT = ROOT / "docs" / "hire-ready" / "audit"
SITE = "https://solomonsmith.dev/"

spec = importlib.util.spec_from_file_location("link_qa", SCRIPT)
link_qa = importlib.util.module_from_spec(spec)
spec.loader.exec_module(link_qa)


class FakeResponse:
    def __init__(self, url, status=200):
        self.url = url
        self.status = status

    def geturl(self):
        return self.url

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


class HealthCheckTest(unittest.TestCase):
    def run_health(self, answers=None):
        """Run `link_qa.py --health`.

        answers maps a URL to a list of outcomes, one per request; the last one
        repeats. An outcome is a FakeResponse or an exception. Any other URL
        answers 200. Returns (exit code, printed text, requested URLs).
        """
        answers = {url: list(items) for url, items in (answers or {}).items()}
        requested = []

        def urlopen(req, timeout=None):
            url = req.full_url
            requested.append(url)
            items = answers.get(url)
            if not items:
                return FakeResponse(url)
            item = items.pop(0) if len(items) > 1 else items[0]
            if isinstance(item, Exception):
                raise item
            return item

        out = io.StringIO()
        with mock.patch("urllib.request.urlopen", urlopen), \
                mock.patch("time.sleep"), \
                mock.patch.object(Path, "write_text", side_effect=AssertionError("wrote a file")), \
                contextlib.redirect_stdout(out):
            code = link_qa.main(["--health"])
        return code, out.getvalue(), requested

    def http_error(self, url, status):
        return urllib.error.HTTPError(url, status, "bad", None, None)

    def test_passes_when_every_site_url_succeeds(self):
        code, _, _ = self.run_health()
        self.assertEqual(code, 0)

    def test_requests_every_listed_site_url_and_no_other_host(self):
        _, _, requested = self.run_health()
        self.assertEqual(requested, [u for u in link_qa.URLS if u.startswith(SITE)])
        self.assertIn(SITE, requested)
        self.assertIn(SITE + "assets/resume/SolomonSmithResume.pdf", requested)

    def test_fails_and_names_the_url_when_one_is_not_a_success(self):
        url = SITE + "resume/"
        code, text, _ = self.run_health({url: [self.http_error(url, 404)]})
        self.assertEqual(code, 1)
        self.assertIn(f"FAIL 404 {url}", text)

    def test_fails_when_a_url_cannot_be_reached(self):
        code, text, _ = self.run_health({SITE: [urllib.error.URLError("no route")]})
        self.assertEqual(code, 1)
        self.assertIn("no route", text)

    def test_fails_when_a_url_ends_on_another_host(self):
        code, text, _ = self.run_health({SITE: [FakeResponse("https://parked.example/")]})
        self.assertEqual(code, 1)
        self.assertIn("https://parked.example/", text)

    def test_a_failure_that_clears_on_a_retry_passes(self):
        url = SITE + "log/"
        code, _, requested = self.run_health({url: [self.http_error(url, 503), FakeResponse(url)]})
        self.assertEqual(code, 0)
        self.assertEqual(requested.count(url), 2)
        self.assertEqual(requested.count(SITE), 1)

    def test_leaves_the_audit_files_alone(self):
        before = {p.name: p.read_bytes() for p in AUDIT.glob("link-qa.*")}
        self.run_health()
        self.assertEqual({p.name: p.read_bytes() for p in AUDIT.glob("link-qa.*")}, before)


if __name__ == "__main__":
    unittest.main()
