import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Scholar OS — Your academic workspace", template: "%s · Scholar OS" },
  description: "One connected workspace for your subjects, learning, deadlines, assessments, and academic progress.",
  applicationName: "Scholar OS"
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
