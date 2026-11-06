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
6. [ ] Accounts + cloud saving (Supabase), per-user daily limit
7. [ ] Deploy to Vercel

## Later / ideas

- **End-of-session recap:** key insight, pattern used, mistakes made; save for review /
  spaced repetition.
- **Memory across notes** (opt-in).
- **Folders** in the sidebar (e.g. Arrays, DP, Graphs).
- **Bring your own AI:** "Connect with OpenRouter" (OAuth, user pays their own credits) and
  "paste your own AI provider API key". Note: consumer chatbot subscriptions can't be
  linked by third-party sites.
- Pick a final name (Nudge is a placeholder).
