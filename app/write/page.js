import Link from "next/link";

export const metadata = {
  title: "Nudge — notebook",
};

// Placeholder until the notebook (sidebar + editor) is built.
export default function WritePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "16px",
        textAlign: "center",
      }}
    >
      <div>
        <p style={{ fontFamily: "var(--font-serif), Georgia, serif", fontSize: 22 }}>
          The notebook is being built.
        </p>
        <Link href="/" style={{ display: "inline-block", marginTop: 16, color: "var(--muted)" }}>
          ← Back home
        </Link>
      </div>
    </main>
  );
}
