import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import LiveDemo from "@/components/demo/LiveDemo";
import styles from "./page.module.css";

function Logo() {
  return (
    <Link href="/" className={styles.logo} aria-label="Nudge home">
      <svg viewBox="0 0 28 16" width="24" height="14" aria-hidden="true">
        <circle cx="4" cy="8" r="1.6" fill="currentColor" opacity="0.3" />
        <circle cx="10" cy="8" r="2.4" fill="currentColor" opacity="0.55" />
        <circle cx="19" cy="8" r="5" fill="currentColor" />
      </svg>
      nudge.
    </Link>
  );
}

// Loose dots around the CTA, like the margin of a well-used notebook.
function Specks({ className }) {
  return (
    <svg className={className} viewBox="0 0 60 90" aria-hidden="true">
      <circle cx="14" cy="10" r="3.5" />
      <circle cx="30" cy="40" r="9" />
      <circle cx="10" cy="44" r="1.6" />
      <circle cx="44" cy="22" r="1.2" />
      <circle cx="38" cy="78" r="3" />
      <circle cx="22" cy="64" r="1.4" />
    </svg>
  );
}

const STEPS = [
  {
    title: "You write",
    body: "Work the problem in plain words: your approach, your guesses, the parts you're unsure of.",
  },
  {
    title: "It reads along",
    body: "Press Enter and Nudge reads the line. If something's off, it underlines it and asks the question that gets you unstuck.",
  },
  {
    title: "It draws it out",
    body: "Diagrams, graphs, tables or walkthroughs show up when a picture explains it better than words.",
  },
];

export default function Home() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Logo />
        <nav className={styles.nav}>
          <a href="#about" className={styles.navLink}>About</a>
          <a href="#pricing" className={styles.navLink}>Pricing</a>
          <ThemeToggle />
          <div className={styles.ctaWrap}>
            <Link href="/write" className={styles.button}>Start writing</Link>
            <span className={styles.scribble} aria-hidden="true">
              <svg viewBox="0 0 60 30" width="46" height="24">
                <path d="M4 26 C 20 26, 38 20, 52 6 M43 7 L53 5 L52 15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>go on, try it</span>
            </span>
          </div>
        </nav>
      </header>

      <main>
        <section className={styles.hero}>
          <h1 className={styles.headline}>
            A notebook that
            <br />
            nudges you there.
          </h1>

          <div className={styles.pitch}>
            <p>
              You write. Nudge questions, hints and draws, right beside your words. It never hands
              you the answer.
            </p>
            <div className={styles.pitchCta}>
              <Specks className={styles.specks} />
              <Link href="/write" className={styles.button}>Start writing</Link>
              <span className={styles.free}>Free to start.</span>
            </div>
          </div>

          <div className={styles.demo}>
            <LiveDemo />
          </div>
        </section>

        <section id="about" className={styles.section}>
          <h2 className={styles.sectionTitle}>Think it through yourself.</h2>
          <p className={styles.sectionLead}>
            Pasting a problem into a chatbot gets it solved, but you don&apos;t keep it. Nudge works
            the other way: you do the thinking, and it steps in only where you&apos;re stuck. LeetCode,
            physics, math, essays, or anything else.
          </p>
          <ol className={styles.steps}>
            {STEPS.map((step, i) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.stepNum}>0{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" className={styles.section}>
          <h2 className={styles.sectionTitle}>Free.</h2>
          <p className={styles.sectionLead}>
            Start writing right away. Sign in with Google to get nudges, with a daily allowance on the
            house, and your notes follow you to any device. Bringing your own AI for unlimited use is
            coming soon.
          </p>
          <Link href="/write" className={styles.button}>Start writing</Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <Logo />
        <span>Built for people who want to actually learn it.</span>
        <Link href="/privacy" className={styles.footerLink}>Privacy</Link>
      </footer>
    </div>
  );
}
