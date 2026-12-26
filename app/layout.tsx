import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mercury | Finance Ops",
  description: "Outstanding invoice reminders and collections dashboard.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

const themeBootScript = `
(function(){
  try {
    var raw = localStorage.getItem('mercury.theme.v1');
    var prefs = raw ? JSON.parse(raw) : { mode: 'light', accent: 'sky', fontSize: 'md' };
    var mode = prefs.mode || 'light';
    var accent = prefs.accent || 'sky';
    var fontSize = prefs.fontSize || 'md';
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    root.classList.toggle('dark', !!dark);
    root.dataset.accent = accent;
    root.dataset.fontSize = fontSize;
    var scale = fontSize === 'sm' ? '0.92' : fontSize === 'lg' ? '1.08' : '1';
    root.style.setProperty('--app-font-scale', scale);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
      data-accent="sky"
      data-font-size="md"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full bg-background text-foreground antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
