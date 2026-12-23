## Before engineering

I spent more than ten years in professional kitchens and worked my way from dishwasher to Head Chef in high-volume restaurants. I learned to run a team through a rush, fix problems in real time, and refine a process until it holds up every night. That is still how I approach production systems.

---

I build LLM-backed features for products where a confident wrong answer costs more than no answer, and I write the tests that prove they refuse correctly. Getting a model to answer is the easy part. The work I care about is proving the answer is grounded, refusing when it is not, and keeping the service running after the demo.

I'm a founding engineer at Recursa AI / CourtRules, the second engineer on a two-person team. I shipped the judge assistant, a retrieval-grounded Q&A feature that renders a claim only when its quoted sentence appears verbatim in the filed court order. Its tests caught a bypass, an invented quote passing on a plausible source index, before release. My own projects follow the same pattern: SOC Triage AI refuses out-of-scope alerts, ARDA's 618 passing tests run with no API keys or network, and PhishGuard documents the dataset leakage I found and fixed.

## How I work

- **Measure first.** I set up an eval or a test before I start tuning, so I can tell whether a change actually helped.
- **Find the real cause.** SOC Triage AI kept returning empty technique lists for phishing alerts. A stronger prompt and a retry did not fix it. The corpus split the technique IDs away from the text the retriever found.
- **Write it down.** READMEs, .env.example files, and LIMITATIONS.md, so the next person can run the code and understand my decisions without asking me.

I don't build weapons or mass surveillance.

## What I'm looking for

Full-time Forward Deployed Engineer and AI/ML engineering roles starting January 2027, especially retrieval-grounded LLM features, LLM evaluation, or AI platform work. I'm based in Montclair, CA, and open to remote work or relocation.
