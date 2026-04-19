import type { ReactNode } from "react";

export const metadata = {
  title: "monorepo-secrets-example",
  description: "Reference monorepo for per-package env vars",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, -apple-system, sans-serif",
          margin: 0,
          padding: "2rem",
          maxWidth: 760,
        }}
      >
        {children}
      </body>
    </html>
  );
}
