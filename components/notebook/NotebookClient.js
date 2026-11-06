"use client";

import dynamic from "next/dynamic";

// Notes and sign-in state live in the browser, so the notebook only renders there.
const NotebookRoot = dynamic(() => import("./NotebookRoot"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "100vh" }} />,
});

export default function NotebookClient() {
  return <NotebookRoot />;
}
