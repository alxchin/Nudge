"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import Dropdown from "./Dropdown";
import CommentRail from "./CommentRail";
import { GoogleIcon } from "./Sidebar";
import { BubbleMenu } from "@tiptap/react/menus";
import { VisualNode } from "./VisualNode";
import {
  NudgeMark,
  SectionLabel,
  HintParagraph,
  LineWatcher,
  findBlock,
  findBlockContaining,
  blockHasNudge,
  addNudgeMark,
  removeNudgeMark,
  insertVisualAfter,
} from "./extensions";
import { SUBJECTS, STYLES, EMPTY_NOTE_TIPS, templateFor, upgradeTemplate, isUntouchedTemplate, isSubjectLocked, isEmptyDoc, newInterview } from "@/lib/notes";
import { askNudge, nudgeMessage } from "@/lib/nudgeApi";
import styles from "./NoteEditor.module.css";

const BookIcon = (
  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
    <path d="M3 3.2c1.8-.6 3.5-.4 5 .8 1.5-1.2 3.2-1.4 5-.8v9.4c-1.8-.6-3.5-.4-5 .8-1.5-1.2-3.2-1.4-5-.8V3.2Z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M8 4v9.4" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);

const BulbIcon = (
  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
    <path d="M8 1.8a4.2 4.2 0 0 0-2.6 7.5c.5.4.8 1 .8 1.6v.6h3.6v-.6c0-.6.3-1.2.8-1.6A4.2 4.2 0 0 0 8 1.8Z" fill="var(--accent)" />
    <path d="M6.4 13.2h3.2M6.9 14.7h2.2" stroke="var(--muted)" strokeWidth="1.1" strokeLinecap="round" />
  </svg>
);

// Lines shorter than this aren't worth a comment unless they're a question.
const MIN_LINE = 6;

const QUICK_ACTIONS = [
  { id: "hint", label: "Hint" },
  { id: "complexity", label: "Complexity" },
  { id: "edgecases", label: "Edge cases" },
  { id: "visualize", label: "Visualize" },
];

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function NoteEditor({ note, onChange, aiAllowed = true, onSignIn, signInFailed = false, onNoticeShown }) {
  const titleRef = useRef(null);
  const [pending, setPending] = useState([]);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [activeId, setActiveId] = useState(null);
  // { text, signIn? } — a toast; sign-in prompts stay until dismissed.
  const [notice, setNotice] = useState(() =>
    signInFailed ? { text: "Sign-in didn't go through. Try again?", signIn: true } : null
  );

  // A notice handed in from the notebook is shown once, not on every note.
  useEffect(() => {
    if (signInFailed) onNoticeShown?.();
  }, [signInFailed, onNoticeShown]);

  function promptSignIn() {
    setNotice({ text: nudgeMessage("auth"), signIn: true });
  }

  function showError(err) {
    if (err.code === "auth") promptSignIn();
    else setNotice({ text: err.message });
  }

  // The editor is created once, so its callbacks read the latest values here.
  const latest = useRef(null);
  const [onLine] = useState(() => (info) => latest.current?.readLine(info));
  const comments = note.comments ?? [];

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
        paragraph: false,
      }),
      HintParagraph,
      Placeholder.configure({
        // Evaluate every empty line, so each template section can show its prompt.
        showOnlyCurrent: false,
        placeholder: ({ editor, node, hasAnchor }) => {
          if (node.type.name === "sectionLabel") return "Section";
          if (node.type.name === "heading") return "Heading";
          if (node.attrs.hint) return node.attrs.hint;
          if (editor.isEmpty) return EMPTY_NOTE_TIPS.join("\n\n");
          return hasAnchor ? "Write…" : "";
        },
        emptyNodeClass: ({ node }) => (node.attrs.hint ? "is-empty is-hint" : "is-empty"),
      }),
      NudgeMark,
      SectionLabel,
      VisualNode,
      LineWatcher.configure({ onLine }),
    ],
    content: upgradeTemplate(note.content) ?? "",
    immediatelyRender: false,
    editorProps: {
      attributes: { class: styles.prose, "aria-label": "Note body" },
    },
    onUpdate: ({ editor }) => onChange({ content: editor.getJSON() }),
  });

  function context() {
    return {
      title: note.title,
      subject: note.subject,
      style: note.style,
      instruction: note.instruction,
      interview: Boolean(note.interview),
      doc: editor.getText({ blockSeparator: "\n" }),
    };
  }

  async function readLine({ text, pos }) {
    const line = text.trim();
    if (!editor || (line.length < MIN_LINE && !line.endsWith("?"))) return;
    if (!aiAllowed) return promptSignIn();
    const block = editor.state.doc.nodeAt(pos);
    if (block && blockHasNudge(block) && !line.endsWith("?")) return;
    if (pending.some((p) => p.text === text)) return;

    const key = uid();
    setPending((p) => [...p, { key, text, pos }]);
    try {
      const res = await askNudge({
        kind: "line",
        ...context(),
        line: text,
        comments: comments.map((c) => ({ quote: c.quote, text: c.thread[0]?.text })),
      });
      if (!res.comment || editor.isDestroyed) return;
      // The doc may have changed while waiting; find the line again.
      const at = findBlock(editor.state.doc, text, pos);
      if (at === null) return;
      addComment(at, res.quote, { text: res.comment, visual: res.visual });
    } catch (err) {
      showError(err);
    } finally {
      setPending((p) => p.filter((x) => x.key !== key));
    }
  }

  function addComment(blockPos, quote, first, label) {
    const id = uid();
    if (!addNudgeMark(editor, blockPos, quote, id)) return;
    const message = { role: "nudge", text: first.text ?? "", ...(first.visual ? { visual: first.visual } : {}) };
    onChange((n) => ({
      comments: [...(n.comments ?? []), { id, quote, label, thread: [message], createdAt: Date.now() }],
    }));
    setActiveId(id);
  }

  // Quick actions on selected text (Hint, Complexity, Edge cases, Visualize).
  async function runAction(action) {
    if (!editor) return;
    if (!aiAllowed) return promptSignIn();
    const { from, to, $from } = editor.state.selection;
    const selection = editor.state.doc.textBetween(from, to, " ").trim();
    if (!selection) return;
    // Underline only the part inside the first line of the selection.
    const blockText = $from.parent.textContent;
    const quote = $from.parent.textBetween($from.parentOffset, Math.min(to - $from.start(), $from.parent.content.size)).trim() || selection;
    const blockPos = $from.before();
    editor.commands.setTextSelection(to);

    const key = uid();
    setPending((p) => [...p, { key, text: blockText, pos: blockPos }]);
    try {
      const res = await askNudge({
        kind: "action",
        action,
        ...context(),
        selection,
        comments: comments.map((c) => ({ quote: c.quote, text: c.thread[0]?.text })),
      });
      if (editor.isDestroyed) return;
      const at = findBlockContaining(editor.state.doc, quote, blockPos);
      if (at === null) return;
      addComment(at, quote, { text: res.comment, visual: res.visual }, QUICK_ACTIONS.find((a) => a.id === action)?.label);
    } catch (err) {
      showError(err);
    } finally {
      setPending((p) => p.filter((x) => x.key !== key));
    }
  }

  function addVisualToNote(id, visual) {
    if (editor && insertVisualAfter(editor, id, visual)) setNotice({ text: "Added to your note." });
  }

  async function askThread(id, kind, userText) {
    const comment = comments.find((c) => c.id === id);
    if (!comment || busyIds.has(id)) return;
    if (!aiAllowed) return promptSignIn();
    const message = { role: "user", text: userText };
    const thread = [...comment.thread, message];

    const patchThread = (extra) => (n) => ({
      comments: (n.comments ?? []).map((c) => (c.id === id ? { ...c, thread: [...c.thread, extra] } : c)),
    });

    onChange(patchThread(message));
    setBusyIds((s) => new Set(s).add(id));
    try {
      const res = await askNudge({
        kind,
        ...context(),
        thread: thread.map((m, i) => ({ ...m, quote: i === 0 ? comment.quote : undefined })),
      });
      onChange(patchThread({ role: "nudge", text: res.reply ?? "", ...(res.visual ? { visual: res.visual } : {}) }));
    } catch (err) {
      showError(err);
    } finally {
      setBusyIds((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  }

  function resolve(id) {
    if (editor) removeNudgeMark(editor, id);
    onChange((n) => ({ comments: (n.comments ?? []).filter((c) => c.id !== id) }));
    if (activeId === id) setActiveId(null);
  }

  useLayoutEffect(() => {
    latest.current = { readLine };
  });

  // Grow the title textarea with its content.
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [note.title]);

  useEffect(() => {
    if (!notice || notice.signIn) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  function changeSubject(subject) {
    if (!editor) return;
    const doc = editor.getJSON();
    if (isSubjectLocked(doc)) return;
    onChange({ subject });
    const template = templateFor(subject);

    // An untouched worksheet is swapped for the new subject's (or removed).
    if (isUntouchedTemplate(doc)) {
      editor.commands.setContent(template ? { type: "doc", content: template } : "");
      editor.commands.focus("start");
      if (template) editor.commands.setTextSelection(editor.state.doc.firstChild.nodeSize + 1);
      return;
    }

    if (!template) return;
    if (isEmptyDoc(doc)) {
      editor.commands.setContent({ type: "doc", content: template });
      editor.commands.focus("start");
      editor.commands.setTextSelection(editor.state.doc.firstChild.nodeSize + 1);
      return;
    }
    // Keep what's already written: it becomes the first section, and the
    // remaining sections follow it.
    const [first, , ...rest] = template;
    const { from } = editor.state.selection;
    const before = editor.state.doc.content.size;
    editor.commands.insertContentAt(0, first);
    const shift = editor.state.doc.content.size - before;
    editor.commands.insertContentAt(editor.state.doc.content.size, rest);
    editor.commands.setTextSelection(from + shift);
  }

  // New, empty notes ask what they're for. Typing anything means "Universal".
  const showPicker = !note.subjectPicked && note.subject === "universal" && isEmptyDoc(note.content) && !comments.length;

  function pickSubject(subject) {
    onChange({ subjectPicked: true });
    changeSubject(subject);
    if (!templateFor(subject)) editor?.commands.focus("start");
  }

  function toggleInterview() {
    onChange({ interview: note.interview ? null : newInterview() });
  }

  function onTitleKey(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      editor?.commands.focus("start");
    }
  }

  // Clicking underlined words opens their comment.
  function onBodyClick(e) {
    const mark = e.target.closest?.("[data-nudge]");
    setActiveId(mark ? mark.dataset.nudge : null);
  }

  return (
    <div className={styles.layout}>
      <article className={styles.note}>
        <div className={styles.toolbar}>
          <Dropdown
            label="Subject"
            icon={BookIcon}
            value={note.subject}
            options={SUBJECTS}
            onChange={changeSubject}
            locked={
              isSubjectLocked(upgradeTemplate(note.content)) &&
              "This worksheet is in use, so its subject is set. Start a new note for a different subject."
            }
          />
          <Dropdown label="Style" icon={BulbIcon} value={note.style} options={STYLES} onChange={(style) => onChange({ style })} />
          <button
            type="button"
            className={`${styles.modeToggle} ${note.interview ? styles.modeOn : ""}`}
            aria-pressed={Boolean(note.interview)}
            onClick={toggleInterview}
            title="Timed practice: Nudge acts like an interviewer"
          >
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <circle cx="8" cy="9" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 6.2V9l1.8 1.2M6.5 1.8h3M8 1.8v1.9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            Interview
          </button>
        </div>

        <label className={styles.instruction}>
          <span className={styles.instructionLabel}>
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
              <path d="M3 13l.6-2.6L10.8 3.2a1.4 1.4 0 0 1 2 2L5.6 12.4 3 13Z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
            </svg>
            Tell Nudge
          </span>
          <input
            className={styles.instructionInput}
            value={note.instruction}
            onChange={(e) => onChange({ instruction: e.target.value })}
            placeholder="anything it should know, like “exam on Monday”"
            maxLength={200}
          />
        </label>

        <textarea
          ref={titleRef}
          className={styles.title}
          value={note.title}
          onChange={(e) => onChange({ title: e.target.value.replace(/\n/g, "") })}
          onKeyDown={onTitleKey}
          placeholder="Untitled"
          rows={1}
          autoFocus={!note.title && isEmptyDoc(note.content)}
          aria-label="Note title"
        />

        {showPicker && (
          <div className={styles.picker} role="group" aria-labelledby="picker-title">
            <p id="picker-title" className={styles.pickerTitle}>
              What&apos;s this note for?
              <span>Pick one, or just start writing. You can change it later.</span>
            </p>
            <div className={styles.pickerGrid}>
              {SUBJECTS.map((s) => (
                <button key={s.id} type="button" className={styles.pickerItem} onClick={() => pickSubject(s.id)}>
                  <span className={styles.pickerLabel}>{s.label}</span>
                  <span className={styles.pickerBlurb}>{s.blurb}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <EditorContent editor={editor} className={styles.body} onClick={onBodyClick} />

        {editor && (
          <BubbleMenu
            editor={editor}
            options={{ placement: "top", offset: 8 }}
            shouldShow={({ editor: ed, state }) =>
              ed.isEditable && !state.selection.empty && !ed.isActive("codeBlock") && !ed.isActive("visual") &&
              state.doc.textBetween(state.selection.from, state.selection.to, " ").trim().length > 1
            }
          >
            <div className={styles.bubble} role="toolbar" aria-label="Ask Nudge about the selection">
              {QUICK_ACTIONS.map((a) => (
                <button key={a.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runAction(a.id)}>
                  {a.label}
                </button>
              ))}
            </div>
          </BubbleMenu>
        )}
      </article>

      <CommentRail
        editor={editor}
        comments={comments}
        pending={pending}
        busyIds={busyIds}
        activeId={activeId}
        onActivate={setActiveId}
        onReply={(id, text) => askThread(id, "reply", text)}
        onHint={(id) => askThread(id, "hint", "Bigger hint, please.")}
        onVisualize={(id) => askThread(id, "visualize", "Can you visualize this?")}
        onAddVisual={addVisualToNote}
        onAnswer={(id) => askThread(id, "answer", "Show me the answer.")}
        onResolve={resolve}
      />

      {notice && (
        <div className={`${styles.toast} ${notice.signIn ? styles.toastAction : ""}`} role="status">
          <span>{notice.text}</span>
          {notice.signIn && onSignIn && (
            <>
              <button className={styles.toastSignIn} onClick={onSignIn}>
                <GoogleIcon />
                Sign in with Google
              </button>
              <button className={styles.toastClose} onClick={() => setNotice(null)} aria-label="Dismiss">
                ×
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
