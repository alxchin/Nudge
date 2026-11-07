import NotebookClient from "@/components/notebook/NotebookClient";

export const metadata = {
  // Replaced with "<note title> · Nudge" once a note is open.
  title: "Nudge | A notebook that nudges you there",
};

export default function WritePage() {
  return <NotebookClient />;
}
