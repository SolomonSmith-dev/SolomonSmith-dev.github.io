#!/usr/bin/env python3
"""Convert the canonical plain-text resume into the site's resume content.

Reads the resume at --source (the .md in swe-job-hunt/MATERIALS, which is a
plain-text layout, not Markdown) and writes --out, the JSON that the /resume/
page renders (schema: src/content/resumeSchema.ts). The page text (heading,
lede, buttons) lives in the page; everything from the resume lives in the JSON.

Stdlib only. Deterministic: the same input always produces the same output.

Source layout the parser expects:

    NAME
    contact | fields | separated | by pipes
    tagline | separated | by pipes

    SECTION HEADING IN CAPS
    Entry title | org or detail | dates | location      <- pipe-separated head
    optional one-line description                      <- no leading "- "
    - bullet
    - bullet

    SKILLS
    Category: comma, separated, items

Run through scripts/sync-resume.sh rather than by hand.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

URL_RE = re.compile(r"^(?:https?://)?((?:github\.com|linkedin\.com|[\w.-]+\.(?:app|dev|com|io|org))(?:/\S*)?)$")
EMAIL_RE = re.compile(r"^[\w.+-]+@[\w-]+\.[\w.]+$")
EM_DASH = chr(0x2014)  # by number, so this file passes the no-em-dash rule
DOT = " · "  # the middle dot between meta fields


def is_heading(line: str) -> bool:
    return bool(line) and line == line.upper() and any(c.isalpha() for c in line) and " | " not in line


def title_case_heading(h: str) -> str:
    """EDUCATION -> Education, OPEN SOURCE -> Open source."""
    words = h.lower().split()
    return " ".join([words[0].capitalize()] + words[1:])


def parse(text: str) -> dict:
    lines = [ln.rstrip() for ln in text.splitlines()]
    while lines and not lines[0].strip():
        lines.pop(0)
    if len(lines) < 3:
        sys.exit("resume_md: source has fewer than three header lines")
    name, contact, tagline = lines[0].strip(), lines[1].strip(), lines[2].strip()
    sections: list[tuple[str, list]] = []
    current: list | None = None
    entry: dict | None = None
    for raw in lines[3:]:
        line = raw.strip()
        if not line:
            entry = None
            continue
        if is_heading(line):
            current = []
            sections.append((line, current))
            entry = None
            continue
        if current is None:
            sys.exit(f"resume_md: text before the first section heading: {line!r}")
        if line.startswith("- "):
            if entry is None:
                sys.exit(f"resume_md: bullet with no entry: {line!r}")
            entry["bullets"].append(line[2:].strip())
        elif " | " in line:
            entry = {"head": [f.strip() for f in line.split(" | ")], "desc": [], "bullets": []}
            current.append(entry)
        elif ": " in line and entry is None and sections[-1][0] == "SKILLS":
            cat, items = line.split(": ", 1)
            # A value with its own colon is a sentence ("10+ years: Dishwasher promoted to Head Chef"), not a list.
            parts = [items.strip()] if ": " in items else [i.strip() for i in items.split(", ")]
            current.append({"category": cat.strip(), "items": parts})
        elif entry is not None:
            entry["desc"].append(line)
        else:
            # A one-line entry with no pipes (rare); treat as its own head.
            entry = {"head": [line], "desc": [], "bullets": []}
            current.append(entry)
    return {"name": name, "contact": contact, "tagline": tagline, "sections": sections}


def contact_items(contact: str) -> list:
    """Location, email and profile links. The phone number stays off the public page.

    No phone pattern to get wrong: a field that is not an email or a link and
    holds any digit is left out.
    """
    items = []
    for field in contact.split(" | "):
        f = field.strip()
        item = {"text": f}
        link = URL_RE.match(f)
        if EMAIL_RE.match(f):
            item["url"] = f"mailto:{f}"
        elif link:
            item["url"] = f"https://{link.group(1)}"
        elif any(c.isdigit() for c in f):
            continue
        items.append(item)
    return items


def entry_content(e: dict, kind: str) -> dict:
    """One entry as title, optional org, meta and url, plus its notes and bullets."""
    head = e["head"]
    url = None
    if kind == "EXPERIENCE":
        title = head[0]
        org = head[1] if len(head) > 1 else ""
        meta = DOT.join(head[2:])
    elif kind == "EDUCATION":
        degree = head[1] if len(head) > 1 else ""
        title = degree or head[0]
        org = head[0] if degree else ""
        meta = DOT.join(head[2:])
    else:  # PROJECTS, OPEN SOURCE and anything else: title [| detail] [| link]
        link = next((h for h in head[1:] if URL_RE.match(h)), None)
        details = [h for h in head[1:] if h != link]
        title = head[0]
        if link:
            url = f"https://{URL_RE.match(link).group(1)}"
        org = details[0] if details else ""
        meta = DOT.join(details[1:])
    out = {"title": title}
    for key, value in (("url", url), ("org", org), ("meta", meta)):
        if value:
            out[key] = value
    out["notes"] = e["desc"]
    out["bullets"] = e["bullets"]
    return out


def content(r: dict) -> dict:
    sections = []
    for heading, items in r["sections"]:
        section = {"title": title_case_heading(heading)}
        if heading == "SKILLS":
            section["kind"] = "skills"
            section["groups"] = items
        else:
            section["kind"] = "entries"
            section["entries"] = [entry_content(e, heading) for e in items]
        sections.append(section)
    return {
        "tagline": [t.strip() for t in r["tagline"].split(" | ")],
        "contact": contact_items(r["contact"]),
        "sections": sections,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--source", required=True, type=Path, help="canonical resume .md (plain-text layout)")
    ap.add_argument("--out", required=True, type=Path, help="resume content JSON to write")
    args = ap.parse_args()

    text = args.source.read_text(encoding="utf-8")
    if EM_DASH in text:
        sys.exit("resume_md: source contains an em dash; fix the resume first")
    resume = parse(text)
    skills = next((items for h, items in resume["sections"] if h == "SKILLS"), None)
    if not skills:
        sys.exit("resume_md: no SKILLS section in source")
    for required in ("EDUCATION", "EXPERIENCE", "PROJECTS"):
        if required not in {h for h, _ in resume["sections"]}:
            sys.exit(f"resume_md: no {required} section in source")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(content(resume), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {args.out} ({len(resume['sections'])} sections, {len(skills)} skill groups)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
