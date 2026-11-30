import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Laboratório Invisível",
  description:
    "Protótipo Hack Brasil 2026: sala temporária para previsões e medições do experimento do pêndulo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#241f56",
};

function MarcaPendulo() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="13" cy="4" r="2.2" fill="#fff" />
      <line x1="13" y1="4" x2="7.5" y2="18.5" stroke="#c7c9f5" strokeWidth="1.6" />
      <circle cx="7.5" cy="20" r="3.4" fill="#a5b4fc" />
    </svg>
  );
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topbar">
          <MarcaPendulo />
          <span>Laboratório Invisível</span>
          <small>protótipo · Hack Brasil 2026</small>
        </header>
        {children}
      </body>
    </html>
  );
}
