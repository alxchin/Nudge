import Link from "next/link";
import styles from "./Logo.module.css";

// The Nudge mark: four dots that dip and rise like a nudged ball, the last
// one in the accent color. The viewBox is cropped to the dots so the mark
// lines up with the word.
export function LogoMark({ className }) {
  return (
    <svg viewBox="3.4 7.6 25.4 16.9" className={className} aria-hidden="true">
      <circle cx="8.6" cy="12.8" r="4.8" fill="currentColor" />
      <circle cx="15.6" cy="18.9" r="3.4" fill="currentColor" />
      <circle cx="21.9" cy="21.6" r="2.5" fill="currentColor" />
      <circle cx="26.3" cy="17.7" r="1.9" fill="var(--accent)" />
    </svg>
  );
}

// "stacked": mark above the word (the main logo). "inline": side by side,
// for tight spots like the sidebar and footer.
export default function Logo({ variant = "stacked", href = "/", onClick, className = "" }) {
  return (
    <Link href={href} onClick={onClick} className={`${styles.logo} ${styles[variant]} ${className}`} aria-label="Nudge home">
      <LogoMark className={styles.mark} />
      <span className={styles.word}>nudge</span>
    </Link>
  );
}
