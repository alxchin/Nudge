import { Geist, Newsreader, Caveat } from "next/font/google";
import "./globals.css";

const sans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Serif voice for everything the AI "says" in the notebook.
const serif = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const hand = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
});

export const metadata = {
  title: "Nudge | A notebook that nudges you there",
  description:
    "Write your thinking. Nudge reads along, asks the right question and draws it out, without handing you the answer.",
};

// Applies a saved theme before first paint so there's no light/dark flash.
const themeScript = `try{var t=localStorage.getItem("nudge-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} ${hand.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
