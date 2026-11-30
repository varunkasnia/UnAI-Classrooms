import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/jetbrains-mono/400.css";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Providers } from "./components/providers";
import { Shell } from "./components/shell";

export const metadata: Metadata = {
  title: {
    default: "PracticX | Robotics Engineering Studio",
    template: "%s | PracticX",
  },
  description:
    "University robotics theory, commissioning and assessment in one engineering studio.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
