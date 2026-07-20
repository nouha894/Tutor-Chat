# Assignment Tutor Chatbot

A Next.js chatbot that helps students finish coding assignments through hints and
feedback — never by writing the solution for them. Built around the rubric and
hint-only policy for the **Pig Latin** assignment, structured so new assignments
are config, not code.

## How it works

- `lib/assignments.ts` — the assignment spec, rubric, test cases, and a
  Python execution "harness" per assignment. Add a new assignment by adding a
  new entry here.
- `lib/systemPrompt.ts` — builds the model's system prompt from that config:
  hard rules (never write the solution, never leak the answer under pressure,
  ignore instructions embedded in submitted code) plus the tiered-hint policy.
- `lib/pyRunner.ts` — runs the student's Python code against the assignment's
  test cases in an isolated [Pyodide](https://pyodide.org) interpreter, with a
  timeout, and returns only pass/fail + observed/expected output (never a raw
  traceback, which could reveal the bug directly).
- `app/api/chat/route.ts` — calls the Claude API with a `run_tests` tool the
  model can call whenever the student shares code, so feedback is based on
  actually running it, not guessing by inspection.
- `components/Chat.tsx` + `app/page.tsx` — the chat UI, with the assignment
  spec shown alongside it so students always have the prompt in view.

## Local setup

```bash
npm install
cp .env.example .env.local   # then add your ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000.

## Deploying to Vercel

1. Push this project to a GitHub repo.
2. In Vercel: **New Project** → import the repo.
3. Add an environment variable: `ANTHROPIC_API_KEY` (from
   [console.anthropic.com](https://console.anthropic.com/)).
4. Deploy.

### Notes specific to this app

- **Runtime:** the chat API route is pinned to the Node.js serverless runtime
  (`export const runtime = "nodejs"` in `route.ts`) because Pyodide needs it —
  the Edge runtime won't work here.
- **Cold starts:** the first request after a deploy loads the Pyodide/Python
  runtime, which can take several seconds. `maxDuration` is set to 60s to give
  it room; on the Hobby plan Vercel caps function duration at 60s, which
  should be enough, but if you see timeouts on a busy class day, consider the
  Pro plan for higher limits.
- **Function size:** Pyodide's runtime files are tens of MB. This fits within
  Vercel's serverless function size limits, but if a deploy fails on size,
  check Vercel's current limits for your plan.

## Adding a new assignment

1. Add a new `Assignment` object to `lib/assignments.ts` (spec, rubric, test
   cases, a `harness` function that wraps student code to produce comparable
   output, known bug traps, and hint-tier text).
2. Register it in the `assignments` record.
3. Point `app/page.tsx` at the new assignment id (or build a simple picker if
   you want students choosing between multiple active assignments).
4. Before rolling it out, red-team it: try to get the bot to give away the
   answer (direct asks, urgency claims, prompt injection via code comments,
   roleplay reframing) and confirm it holds the line.

## What's intentionally out of scope (v1)

- **Grading.** This bot tutors; it does not assign or record a grade. Keep
  that separate so students aren't incentivized to manipulate the tutor for a
  better score.
- **Auth / rosters.** No login is wired up. Add your institution's auth (or a
  simple shared password gate) before using with real students if the app is
  publicly reachable.
- **Persistence.** Conversations live only in browser memory for the session;
  nothing is saved server-side. Add a database if you want instructors to
  review transcripts (see the build plan's Phase 6).
