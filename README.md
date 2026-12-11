<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
  <img src="docs/logo-light.png" alt="Nudge" width="120">
</picture>

# Nudge

**A notebook that thinks with you, without doing the thinking for you.**

Pasting a LeetCode problem into a chatbot gets it solved, but you don't keep it. Nudge works the
other way around: you write your approach line by line, and when you press Enter it reads what you
wrote, underlines the part that's off, and leaves a short question in the margin. It never hands
over the answer unless you ask for it.

It works for anything you can think through in writing: coding and system design interviews,
math, physics, chemistry, biology, essays.

![The Nudge notebook: margin comments next to underlined phrases, with an array walkthrough added to the note](docs/notebook.png)

## Features

- **Reads as you write.** Press Enter and Nudge reads the line. If there's a gap or a wrong
  assumption, it underlines the exact phrase and comments beside it, like a comment in a shared
  doc. Lines ending in `?` always get a reply. Correct lines are left alone.
- **Hints, not answers.** Each comment has *Bigger hint*, *Visualize* and *Show answer*, so you
  choose how much help you get. Reply to keep the thread going.
- **Draws when a picture helps.** Array walkthroughs with pointers you can step through,
  flowcharts and trees (Mermaid), x/y graphs and tables. Any visual can be added to the note.
- **Quick actions on any selection:** Hint, Complexity, Edge cases, Visualize.
- **Subjects and styles.** Pick a subject and a style: *Hints only*, *Quiz me* or *Push back*.
  "Tell Nudge" adds context like "exam on Monday".
- **Interview worksheets.** New notes ask what they're for. LeetCode lays the note out in five
  numbered sections (understand, examples & edge cases, brute force, optimize, complexity) and
  System design in six (requirements, scale estimates, API, data model, high-level design,
  bottlenecks & trade-offs), each with a prompt for what to write there.
- **Interview mode.** A time box (15–60 min) with start, pause and reset that survives
  refreshes, and Nudge switches to probing like an interviewer.
- **Math and code** render properly: LaTeX via KaTeX and syntax-highlighted code blocks.
- **Your notes, everywhere.** Sign in with Google and notes save to your account. Without an
  account you can still write; notes stay in your browser.
- Light and dark themes, keyboard search (Ctrl/⌘ K), works on phones.

![Landing page with the animated demo](docs/landing.png)

## How it works

```
Browser (Next.js + TipTap editor)
  │  Enter on a line ──► POST /api/nudge { line, note text, subject, style }
  │                          │
  │                          ├─ checks the Supabase session and the daily allowance
  │                          ├─ builds the tutor prompt (lib/ai/prompts.js)
  │                          └─ calls Gemini with a JSON schema, falling back across models
  │  ◄── { comment, quote, visual? }
  │
  ├─ underlines `quote` with a document mark, so it moves with edits and is saved
  ├─ positions the comment in the margin next to it
  └─ renders `visual` (plain data) with its own components
```

A few decisions worth calling out:

- **The model never sends HTML or code.** Visuals come back as plain data
  (`{ kind: "array", steps: [...] }`) that's validated and trimmed on the server
  ([lib/visuals.js](lib/visuals.js)) before the browser renders it.
- **Graphs are drawn from formulas, not from the model's arithmetic.** The model sends
  `x^2 - 4x + 3` and a [small parser](lib/mathExpr.js) evaluates it. It only understands numbers,
  `x`, operators and a fixed list of math functions, so nothing it receives can run as code.
- **The database enforces privacy.** Row-level security in [supabase/schema.sql](supabase/schema.sql)
  means each account can only read and write its own notes, whatever the app code does. The
  daily allowance is counted by database functions users can't edit. A line only uses a nudge
  if Nudge comments on it, and a separate cap on lines read keeps quiet lines from being unlimited.
- **The API key stays on the server.** Gemini is only called from the route handler; the browser
  never sees the key.
- **It falls back across models.** If one Gemini model is busy or out of quota it tries the next.
  Each has its own free quota, which also stretches the free tier.

## Tech stack

Next.js 16 (App Router) · React 19 · TipTap / ProseMirror · Google Gemini API · Supabase (Postgres,
Auth, row-level security) · Mermaid · KaTeX · highlight.js · CSS Modules

## Running it locally

**Requirements:** Node 20+ and a free [Gemini API key](https://aistudio.google.com) (no billing needed).

```bash
git clone https://github.com/alxchin/Nudge.git
cd Nudge
npm install
cp .env.example .env.local   # then add your GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000/write](http://localhost:3000/write).

That's enough to use it: without Supabase settings, Nudge runs in **local mode**. Notes stay in
the browser and anyone using the app can use the AI.

### Adding accounts (optional)

1. Create a free [Supabase](https://supabase.com) project. In the SQL editor, run
   [supabase/schema.sql](supabase/schema.sql). It's safe to run again, and you should after
   pulling changes to it.
2. Copy the project URL and publishable key into `.env.local`.
3. Create an OAuth client in Google Cloud (Web application) with Supabase's callback URL
   (`https://<project>.supabase.co/auth/v1/callback`) as an authorized redirect URI.
4. In Supabase, enable the Google provider with that client ID and secret, and add
   `http://localhost:3000/**` to **Authentication → URL Configuration → Redirect URLs**.

Every setting is described in [.env.example](.env.example).

## Project structure

```
app/
  page.js               Landing page with the animated demo
  write/                The notebook
  api/nudge/route.js    The AI endpoint: auth, allowance, prompts, Gemini
  auth/callback/        Finishes Google sign-in
  privacy/              Privacy policy
components/
  notebook/             Editor, margin comments, sidebar, editor extensions
  visuals/              Array, diagram, plot and table renderers; markdown + math
  demo/                 Scripted landing page demo
lib/
  ai/                   Gemini client and prompts
  visuals.js            Validates visuals from the model
  mathExpr.js           Safe formula parser for plots
  noteStore.js          Browser and Supabase note storage
supabase/schema.sql     Tables, row-level security, usage functions
```

## Scripts

| Command         | What it does                 |
| --------------- | ---------------------------- |
| `npm run dev`   | Start the dev server         |
| `npm run build` | Production build             |
| `npm run start` | Serve the production build   |
| `npm run lint`  | Lint with ESLint             |
