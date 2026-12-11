# Nudge — planning

A notebook that thinks with you. You write your approach; on Enter, the AI reads the line,
underlines what it's reacting to, and leaves a margin comment (a nudge, never the answer).
It draws diagrams / graphs / tables inline when a picture helps.

## Decisions

- **Stack:** Next.js (App Router, JavaScript), hosted on Vercel.
- **Layout:** document editor (not a chat). Left sidebar of notes + folders, center editor,
  right margin for AI comments (Google Docs–style, with reply threads).
- **Isolation:** every note has its own context. No cross-note memory in v1.
- **AI access (v1):** free demo mode on a Gemini free-tier key, server-side only
  (Vercel env var, never sent to the browser). **No billing on that Google project**, so the
  worst case is hitting the rate limit, never a charge.
  - Users must sign in. Per-user daily allowance (~20 nudges).
  - When the limit is hit: "Demo limit reached for today."
  - Provider layer stays swappable so more options can be added later.
- **Styles (per note):** Hints only (default) / Quiz me / Push back.
- **Hint policy:** nudges by default. "Bigger hint" / "Show answer" only when the user asks.
- **Trigger:** on Enter. No live-as-you-type feedback.
- **Modes:** Universal / LeetCode / Math / Physics / Chem / Bio / English.
  - LeetCode mode seeds a template: Understand the problem → Edge cases / questions →
    Brute force → Optimized approach → Complexity.
- **Visuals:** the AI picks what fits: diagrams (Mermaid), math (KaTeX), x/y graphs and
  tables, syntax-highlighted code. Inline in the doc or in a margin bubble.
- **Quick actions:** hint, bigger hint, show answer, check complexity, edge cases, visualize this.

## Build order

1. [x] Landing page with animated demo
2. [x] Notebook: sidebar + editor, notes saved locally (TipTap editor; subject + style
   dropdowns; "Tell Nudge" per note; Ctrl K search-or-start)
3. [x] AI margin comments (Gemini demo mode): Enter reads the line, underlines the phrase,
   margin comment with thread (Reply / Bigger hint / Show answer / Resolve). Models:
   flash-lite first, falls back to other Flash models on busy/quota. Per-IP daily cap
   (in-memory, best effort) until sign-in exists.
4. [x] Modes + LeetCode template (subject + style shape the prompts)
5. [x] Visuals: AI returns structured data (never HTML/code) for array walkthroughs,
   Mermaid diagrams, plots (formulas parsed by our own safe parser) and tables;
   markdown with KaTeX math + highlighted code in replies; "Add to note" inserts a
   visual block into the doc. Quick actions on selected text: Hint / Complexity /
   Edge cases / Visualize; "Visualize" on any comment thread.
6. [x] Accounts + cloud saving: Google sign-in via Supabase Auth; signed-in notes in
   Postgres with row-level security; guest notes stay in the browser and move into the
   account on first sign-in; AI requires sign-in; per-account daily allowance counted by a
   database function. Privacy page at /privacy.
7. [x] README with screenshots
8. [x] Interview mode (time box in the top bar, interviewer-style prompts), LeetCode
   template redesigned as a numbered worksheet with per-section prompts, switching to
   LeetCode after typing keeps the text as section 01
9. [ ] Small fixes: ~~quiet lines still count toward the allowance~~ (done: a line only counts
   if Nudge comments on it); folders/tags; problem link
10. [ ] Deploy to Vercel, then publish the Google OAuth app (needs homepage + privacy URL)

## Later / ideas

- **Memory across notes** (opt-in).
- **Folders** in the sidebar (e.g. Arrays, DP, Graphs).
- **Bring your own AI:** "Connect with OpenRouter" (OAuth, user pays their own credits) and
  "paste your own AI provider API key". Note: consumer chatbot subscriptions can't be
  linked by third-party sites.
- Pick a final name (Nudge is a placeholder).

## Decided against (for now)

- End-of-session recap, review list / spaced repetition, self-serve account deletion.
