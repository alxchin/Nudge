"use client";

import { useLayoutEffect, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import Dropdown from "./Dropdown";
import { SUBJECTS, STYLES, templateFor, isEmptyDoc } from "@/lib/notes";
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

export default function NoteEditor({ note, onChange }) {
  const titleRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({
        placeholder: ({ node }) =>
          node.type.name === "heading"
            ? "Heading"
            : "Write your thinking… Nudge reads each line when you press Enter.",
      }),
    ],
    content: note.content ?? "",
    immediatelyRender: false,
    editorProps: {
      attributes: { class: styles.prose, "aria-label": "Note body" },
    },
    onUpdate: ({ editor }) => onChange({ content: editor.getJSON() }),
  });

  // Grow the title textarea with its content.
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [note.title]);

  function changeSubject(subject) {
    onChange({ subject });
    const template = templateFor(subject);
    if (template && editor && isEmptyDoc(editor.getJSON())) {
      editor.commands.setContent({ type: "doc", content: template });
      editor.commands.focus("start");
      editor.commands.setTextSelection(editor.state.doc.firstChild.nodeSize + 1);
    }
  }

  function onTitleKey(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      editor?.commands.focus("start");
    }
  }

  return (
    <article className={styles.note}>
      <div className={styles.toolbar}>
        <Dropdown label="Subject" icon={BookIcon} value={note.subject} options={SUBJECTS} onChange={changeSubject} />
        <Dropdown label="Style" icon={BulbIcon} value={note.style} options={STYLES} onChange={(style) => onChange({ style })} />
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

      <EditorContent editor={editor} className={styles.body} />
    </article>
  );
}
