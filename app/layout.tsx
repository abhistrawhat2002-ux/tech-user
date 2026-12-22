import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import AppHeader from "./AppHeader";
import ThemePreferenceScript from "./ThemePreferenceScript";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tech Samprathi 2K27 | NNRG",
  description:
    "A celebration of curiosity, creativity, and code at Nalla Narasimha Reddy Education Society's Group of Institutions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-theme="dark"
      suppressHydrationWarning
      className={`${bricolage.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemePreferenceScript />
        <AppHeader />
        <div className="page-content">{children}</div>
      </body>
    </html>
  );
}
