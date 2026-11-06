"use client";

import dynamic from "next/dynamic";

// Notes live in localStorage, so the notebook only renders in the browser.
const Notebook = dynamic(() => import("./Notebook"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "100vh" }} />,
});

export default function NotebookClient() {
  return <Notebook />;
}
