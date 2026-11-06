"use client";

import { Node } from "@tiptap/react";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import Visual from "@/components/visuals/Visual";
import styles from "./VisualNode.module.css";

function VisualView({ node, deleteNode, selected }) {
  return (
    <NodeViewWrapper className={`${styles.block} ${selected ? styles.selected : ""}`} contentEditable={false} data-drag-handle="">
      <Visual data={node.attrs.data} size="wide" />
      <button className={styles.remove} onClick={deleteNode} aria-label="Remove visual" title="Remove">
        ×
      </button>
    </NodeViewWrapper>
  );
}

// A visual added to the note from a comment. It's stored as plain data in
// the document, so it saves and reloads with the note.
export const VisualNode = Node.create({
  name: "visual",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      data: {
        default: null,
        parseHTML: (el) => {
          try {
            return JSON.parse(el.getAttribute("data-visual"));
          } catch {
            return null;
          }
        },
        renderHTML: (attrs) => ({ "data-visual": JSON.stringify(attrs.data) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-visual]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", HTMLAttributes];
  },

  // How it reads when the note is sent to Nudge as text.
  renderText({ node }) {
    return `[visual: ${node.attrs.data?.title || node.attrs.data?.kind || "diagram"}]`;
  },

  addNodeView() {
    return ReactNodeViewRenderer(VisualView);
  },
});
