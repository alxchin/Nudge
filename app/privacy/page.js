import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata = {
  title: "Privacy — Nudge",
  description: "What Nudge stores, where it goes, and how to delete it.",
};

const UPDATED = "November 6, 2026";
// Where people can reach the owner about their data. Swap for an email if preferred.
const CONTACT = { label: "github.com/alxchin", href: "https://github.com/alxchin" };

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <Link href="/" className={styles.logo}>
        nudge.
      </Link>

      <article className={styles.article}>
        <h1>Privacy</h1>
        <p className={styles.updated}>Last updated {UPDATED}</p>

        <p className={styles.lead}>
          Nudge is a personal project. It keeps as little as it can, never sells anything, and
          has no ads or tracking.
        </p>

        <h2>What Nudge stores</h2>
        <ul>
          <li>
            <strong>Your Google account basics</strong> when you sign in: your name, email address
            and profile picture. They identify your account and show who&apos;s signed in.
          </li>
          <li>
            <strong>Your notes</strong>: titles, what you write, the subject and style you pick,
            anything you type in &ldquo;Tell Nudge,&rdquo; and Nudge&apos;s comments and visuals.
          </li>
          <li>
            <strong>A daily count</strong> of how many nudges you&apos;ve used, to enforce the free
            daily allowance.
          </li>
        </ul>
        <p>
          If you don&apos;t sign in, your notes stay in your browser&apos;s local storage and never
          reach Nudge&apos;s servers.
        </p>

        <h2>Where it lives</h2>
        <p>
          Accounts and notes are stored with{" "}
          <a href="https://supabase.com/privacy" target="_blank" rel="noreferrer">
            Supabase
          </a>{" "}
          in the United States. The database only lets each account read and change its own
          notes. The site is hosted on{" "}
          <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer">
            Vercel
          </a>
          , which keeps standard server logs.
        </p>

        <h2>The AI</h2>
        <p>
          When Nudge reads a line or you use an action like Hint or Visualize, the note&apos;s
          title, its text, your settings and the line or selection are sent to{" "}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
            Google&apos;s Gemini API
          </a>{" "}
          to write the reply. Nudge uses Gemini&apos;s free tier. Under Google&apos;s terms for
          free use, Google may use that content to improve its products, and people at Google
          may review it. <strong>Don&apos;t put passwords or sensitive personal information in your
          notes.</strong>
        </p>

        <h2>Cookies and storage</h2>
        <p>
          Nudge uses cookies only to keep you signed in. Your browser&apos;s local storage holds
          your theme, the note you last had open and, if you&apos;re not signed in, your notes.
          There are no analytics or advertising cookies.
        </p>

        <h2>Deleting your data</h2>
        <p>
          You can delete any note from the notes menu, and it&apos;s removed from the database
          right away. To delete your whole account and everything in it, contact{" "}
          <a href={CONTACT.href} target="_blank" rel="noreferrer">
            {CONTACT.label}
          </a>
          . You can also remove Nudge&apos;s access to your Google account at any time in your{" "}
          <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">
            Google Account settings
          </a>
          .
        </p>

        <h2>Changes</h2>
        <p>If this policy changes, the date at the top changes with it.</p>
      </article>
    </main>
  );
}
