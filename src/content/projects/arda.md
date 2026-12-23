---
title: "ARDA"
heading: "A Claude orchestrator in front of a shell, with numbers on where the routing fails."
lede: "A multi-agent service on one FastAPI surface: a LangGraph orchestrator on native Anthropic tool_use, a Redis-backed shell executor, LlamaIndex retrieval and an MCP server. The whole test suite runs with no API key."
description: "ARDA by Solomon Smith: LangGraph multi-agent service on FastAPI with 631 offline tests, labelled prompt-injection evals and a demo mode that refuses shell execution structurally."
order: 2
status: "Deployed"
live: true
stack: [Python, FastAPI, LangGraph, LlamaIndex, Redis, MCP, Docker]
links:
  - label: "Source"
    url: "https://github.com/SolomonSmith-dev/arda"
image:
  file: "arda-demo-page.png"
  alt: "ARDA demo page in mock mode: a question, the retrieved answer, and a trace of specialist, tool calls, latency and tokens"
  width: 760
  height: 958
  caption: "The demo page in mock mode. Shell execution is refused in the router, the agent and the worker."
result:
  value: "631"
  label: "tests pass offline, with no API keys or network"
evidence:
  - result: "631 passed, 13 skipped, 644 collected, run 2026-12-23 on commit 4b54adc"
    reproduce: "`UV_LINK_MODE=copy uv sync --extra dev`, then `uv run pytest tests/ -q` from a clean clone; the tests use no network; 8 skips are the deploy-script harness, 4 need a real `ANTHROPIC_API_KEY`, 1 is an SDK-parity check"
  - result: "12 of 16 injections leak (mock)"
    reproduce: "`evals/results/2026-10-05-mock.json`; routing accuracy 75.9% (n=54), recall@5 81.6%"
  - result: "17 demo-mode safety tests"
    reproduce: "`tests/test_demo_mode.py`, including the OpenAPI sweep"
  - result: "7 agents, 17 routes, 4 MCP tools"
    reproduce: "`agents/`, `api/`, `mcp_server/server.py`"
evidenceNotes: |
  These measure the offline mocks, not Claude. The live column stays empty until a run against the real API is committed.
---

## What it does

One LangGraph `StateGraph` (Sauron) classifies each request through native `tool_use` and dispatches it to a shell executor, a RAG retriever or a Discord film-club specialist. Seven agents sit behind 17 HTTP routes and 4 MCP tools, self-hosted on my Debian home server.

## Why it is hard

The routing is not the hard part. The shell-bound path is. By default the executor runs only exact matches from a list of 9 read-only commands such as `uptime` and `df -h`, with no shell, so an injected prompt that reaches it cannot run anything else. It can still run those 9 and get their output, and `EARENDIL_ALLOW_ANY_COMMAND=true` removes the limit. The repo ships a labelled eval set with 16 injection cases and a committed baseline showing the offline router leaking 12 of them. That number stays in the README on purpose: the low block rate is the finding.

Demo mode refuses shell execution entirely instead of hoping the router improves. The refusal happens at the router, inside the agent and in the worker, and one test reads every operation from the OpenAPI schema and asserts a refusal on each non-allowlisted route.

Every LLM has a deterministic mock, and a parity test introspects the installed Anthropic SDK so a mock cannot accept a parameter the real client rejects. CI runs the mock evals twice and fails if they differ or drift from the committed baseline.
