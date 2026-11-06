import { Mark, Extension } from "@tiptap/react";

// Underlines the words a margin comment is about. It's part of the document,
// so it moves with edits and is saved with the note.
export const NudgeMark = Mark.create({
  name: "nudge",
  inclusive: false,
  excludes: "",

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-nudge"),
        renderHTML: (attrs) => ({ "data-nudge": attrs.id }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-nudge]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", { ...HTMLAttributes, class: "nudge-mark" }, 0];
  },
});

// Fires `onLine` when Enter is pressed at the end of a written line: the
// moment Nudge reads it. Runs before other Enter handlers and never blocks them.
export const LineWatcher = Extension.create({
  name: "lineWatcher",
  priority: 1000,

  addOptions() {
    return { onLine: null };
  },

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        const block = $from.parent;
        const atEnd = $from.parentOffset === block.content.size;
        if (empty && atEnd && block.type.name === "paragraph") {
          this.options.onLine?.({ text: block.textContent, pos: $from.before() });
        }
        return false;
      },
    };
  },
});

// Helpers for working with the line a comment belongs to.

/** Position of the paragraph whose text is `text`, closest to `nearPos`. */
export function findBlock(doc, text, nearPos = 0) {
  let best = null;
  doc.descendants((node, pos) => {
    if (node.isTextblock) {
      if (node.textContent === text && (best === null || Math.abs(pos - nearPos) < Math.abs(best - nearPos))) {
        best = pos;
      }
      return false;
    }
    return true;
  });
  return best;
}

/** Map a character offset inside a textblock to a document position. */
function offsetToPos(block, blockPos, offset) {
  let seen = 0;
  let result = null;
  block.forEach((child, childOffset) => {
    if (result !== null) return;
    const len = child.isText ? child.text.length : 0;
    if (offset <= seen + len) result = blockPos + 1 + childOffset + (offset - seen);
    seen += len;
  });
  return result ?? blockPos + block.nodeSize - 1;
}

export function blockHasNudge(block) {
  let found = false;
  block.forEach((child) => {
    if (child.marks.some((m) => m.type.name === "nudge")) found = true;
  });
  return found;
}

/** Underline `quote` inside the block at `blockPos` without moving the cursor. */
export function addNudgeMark(editor, blockPos, quote, id) {
  const { state, view } = editor;
  const block = state.doc.nodeAt(blockPos);
  if (!block) return false;
  const text = block.textContent;
  let start = text.indexOf(quote);
  let length = quote.length;
  if (start === -1 || !quote) {
    start = 0;
    length = text.length;
  }
  if (!length) return false;
  const from = offsetToPos(block, blockPos, start);
  const to = offsetToPos(block, blockPos, start + length);
  const tr = state.tr.addMark(from, to, state.schema.marks.nudge.create({ id }));
  tr.setMeta("addToHistory", false);
  view.dispatch(tr);
  return true;
}

export function removeNudgeMark(editor, id) {
  const { state, view } = editor;
  const tr = state.tr;
  state.doc.descendants((node, pos) => {
    if (!node.isText) return;
    const mark = node.marks.find((m) => m.type.name === "nudge" && m.attrs.id === id);
    if (mark) tr.removeMark(pos, pos + node.nodeSize, mark);
  });
  if (tr.docChanged) {
    tr.setMeta("addToHistory", false);
    view.dispatch(tr);
  }
}
