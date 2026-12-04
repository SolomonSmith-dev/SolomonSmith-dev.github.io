"""The resume generator writes content for the Astro site with the same text.

tests/fixtures/resume/ holds one source file and what the old (Jekyll)
generator wrote for it. The new generator must say the same words, in the same
order, with the same links, and no Liquid.

Run from the repository root: python3 -m unittest discover -s tests -v
"""

import json
import re
import subprocess
import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXTURES = ROOT / "tests" / "fixtures" / "resume"
GENERATOR = ROOT / "scripts" / "resume_md.py"
COMMITTED = ROOT / "src" / "content" / "resume" / "resume.json"
PHONE = "(555) 555-0100"


class _Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.links.append(dict(attrs)["href"])
        # A tag boundary separates words, as it does on screen.
        self.text.append(" ")

    def handle_endtag(self, tag):
        # </a> and </span> can sit against punctuation, so they add no space.
        if tag not in ("a", "span"):
            self.text.append(" ")

    def handle_data(self, data):
        self.text.append(data)


def words(text):
    """The words a reader sees. Middle dots only separate fields."""
    return [w for w in text.split() if w != "·"]


def old_page():
    """(words, links) of the Jekyll resume body, without its two button rows."""
    page = (FIXTURES / "before-page.md").read_text(encoding="utf-8")
    body = page.split("\n---\n", 1)[1]
    body = re.sub(r'<div class="btn-row"[^>]*>.*?</div>', "", body, flags=re.DOTALL)
    skills = (FIXTURES / "before-skills.html").read_text(encoding="utf-8")
    body = body.replace("{% include skills.html %}", skills)
    body = re.sub(r"^## (.*)$", r"<h2>\1</h2>", body, flags=re.MULTILINE)
    parser = _Page()
    parser.feed(body)
    parser.close()
    return words("".join(parser.text)), parser.links


def new_content(data):
    """(words, links) of the generated content, in the order a page shows it."""
    text, links = list(data["tagline"]), []
    for item in data["contact"]:
        text.append(item["text"])
        links.append(item.get("url"))
    for section in data["sections"]:
        text.append(section["title"])
        for entry in section.get("entries", []):
            text += [entry["title"], entry.get("org", ""), entry.get("meta", "")]
            text += entry["notes"] + entry["bullets"]
            links.append(entry.get("url"))
        for group in section.get("groups", []):
            text.append(group["category"])
            text += group["items"]
    return words(" ".join(text)), [url for url in links if url]


def run_generator(source, out):
    return subprocess.run(
        [sys.executable, str(GENERATOR), "--source", str(source), "--out", str(out)],
        capture_output=True, text=True, check=False,
    )


class GeneratorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "resume.json"
            result = run_generator(FIXTURES / "source.txt", out)
            if result.returncode != 0:
                raise AssertionError(result.stderr)
            cls.raw = out.read_text(encoding="utf-8")
        cls.data = json.loads(cls.raw)

    def test_same_words_in_the_same_order_as_the_jekyll_page(self):
        self.assertEqual(new_content(self.data)[0], old_page()[0])

    def test_same_links_as_the_jekyll_page(self):
        self.assertEqual(new_content(self.data)[1], old_page()[1])

    def test_no_liquid_and_no_html(self):
        for mark in ("{%", "{{", "<div", "<p ", "<a ", "&middot;", "&amp;"):
            self.assertNotIn(mark, self.raw)

    def test_the_phone_number_stays_off_the_page(self):
        self.assertNotIn(PHONE, self.raw)
        self.assertNotIn("555-0100", self.raw)

    def test_a_phone_number_in_any_common_format_stays_off_the_page(self):
        source = (FIXTURES / "source.txt").read_text(encoding="utf-8")
        for phone in (
            "+1 (555) 555-0100",
            "+1-555-555-0100",
            "+15555550100",
            "5555550100",
            "555.555.0100",
            "(555)555-0100",
            "+44 20 7946 0958",
            "Phone: 555-555-0100",
            "555\N{NON-BREAKING HYPHEN}555\N{NON-BREAKING HYPHEN}0100",
            "555\N{NO-BREAK SPACE}555\N{NO-BREAK SPACE}0100",
            "(555) 555 - 0100",
        ):
            with self.subTest(phone=phone), tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "source.txt"
                path.write_text(source.replace(PHONE, phone), encoding="utf-8")
                out = Path(tmp) / "resume.json"
                result = run_generator(path, out)
                self.assertEqual(result.returncode, 0, result.stderr)
                contact = json.loads(out.read_text(encoding="utf-8"))["contact"]
                self.assertEqual(contact, self.data["contact"])

    def test_same_input_gives_the_same_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "again.json"
            self.assertEqual(run_generator(FIXTURES / "source.txt", out).returncode, 0)
            self.assertEqual(out.read_text(encoding="utf-8"), self.raw)

    def test_an_em_dash_in_the_source_is_refused_and_nothing_is_written(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "source.txt"
            source.write_text(
                (FIXTURES / "source.txt").read_text(encoding="utf-8") + "- a " + chr(0x2014) + " b\n",
                encoding="utf-8",
            )
            out = Path(tmp) / "resume.json"
            result = run_generator(source, out)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("em dash", result.stderr)
            self.assertFalse(out.exists())


class CommittedContentTests(unittest.TestCase):
    def test_committed_resume_content_has_no_liquid_and_no_phone(self):
        raw = COMMITTED.read_text(encoding="utf-8")
        self.assertNotIn("{%", raw)
        self.assertNotIn("{{", raw)
        # No run of ten or more digits, however it is spaced or punctuated.
        self.assertNotRegex(raw, r"\d(?:[ ().+-]{0,2}\d){9,}")


if __name__ == "__main__":
    unittest.main()
