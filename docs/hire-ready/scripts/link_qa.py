#!/usr/bin/env python3
"""Check critical live portfolio URLs.

    python3 docs/hire-ready/scripts/link_qa.py            # every URL; writes audit/link-qa.*
    python3 docs/hire-ready/scripts/link_qa.py --health   # Health check; writes no file

The Health check requests only the Site's own URLs. deploy.yml runs it after
each publish. Exit 0 when every URL is good, 1 when one is not.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

SITE = "https://solomonsmith.dev/"
# A new publish can take a moment to reach every edge server.
HEALTH_ATTEMPTS = 3
HEALTH_WAIT_SECONDS = 20

URLS = [
    "https://solomonsmith.dev/",
    "https://solomonsmith.dev/about/",
    "https://solomonsmith.dev/projects/",
    "https://solomonsmith.dev/resume/",
    "https://solomonsmith.dev/blog/",
    "https://solomonsmith.dev/log/",
    "https://solomonsmith.dev/card/",
    "https://solomonsmith.dev/assets/resume/SolomonSmithResume.pdf",
    "https://solomonsmith.dev/projects/courtrules/",
    "https://solomonsmith.dev/projects/arda/",
    "https://solomonsmith.dev/projects/soc-triage-ai/",
    "https://solomonsmith.dev/projects/sentinel/",
    "https://solomonsmith.dev/projects/phishguard/",
    "https://solomonsmith.dev/projects/docmind/",
    "https://solomonsmith.dev/projects/agentic-engineering-os/",
    "https://courtrules.app/",
    "https://github.com/SolomonSmith-dev/arda",
    "https://github.com/SolomonSmith-dev",
    "https://linkedin.com/in/solomonsmithdev",
]


def check(url: str) -> dict:
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": "hire-ready-link-qa/0.1"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return {"url": url, "status": resp.status, "final": resp.geturl(), "ok": 200 <= resp.status < 400}
    except urllib.error.HTTPError as e:
        e.close()
        return {"url": url, "status": e.code, "final": url, "ok": False, "error": str(e)}
    except Exception as e:  # noqa: BLE001
        return {"url": url, "status": None, "final": url, "ok": False, "error": str(e)}


def check_site(url: str) -> dict:
    """check(), but a page that ends on another host is not the Site."""
    row = check(url)
    if row["ok"] and not row["final"].startswith(SITE):
        return {**row, "ok": False, "error": f"ended on {row['final']}"}
    return row


def health_check() -> int:
    """Request every Site URL in URLS. Retry the ones that fail. Write no file."""
    rows = {u: check_site(u) for u in URLS if u.startswith(SITE)}
    for _ in range(HEALTH_ATTEMPTS - 1):
        bad = [u for u, r in rows.items() if not r["ok"]]
        if not bad:
            break
        time.sleep(HEALTH_WAIT_SECONDS)
        rows.update({u: check_site(u) for u in bad})
    for url, row in rows.items():
        if row["ok"]:
            print(f"ok {row['status']} {url}")
        else:
            print(f"FAIL {row['status']} {url}: {row.get('error')}")
    return 0 if all(r["ok"] for r in rows.values()) else 1


def main(argv: list[str]) -> int:
    if argv == ["--health"]:
        return health_check()
    if argv:
        print(f"Unknown arguments: {' '.join(argv)}", file=sys.stderr)
        return 2
    rows = [check(u) for u in URLS]
    out = Path(__file__).resolve().parents[1] / "audit" / "link-qa.json"
    out.write_text(json.dumps({"results": rows}, indent=2) + "\n")
    bad = [r for r in rows if not r["ok"]]
    md = ["# Link QA", "", "| URL | Status | OK |", "| --- | --- | --- |"]
    for r in rows:
        md.append(f"| `{r['url']}` | {r.get('status')} | {'yes' if r['ok'] else 'NO'} |")
    if bad:
        md += ["", "## Failures", ""]
        for r in bad:
            md.append(f"- {r['url']}: {r.get('error') or r.get('status')}")
    (out.with_suffix(".md")).write_text("\n".join(md) + "\n")
    print(json.dumps({"checked": len(rows), "failures": len(bad)}, indent=2))
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
