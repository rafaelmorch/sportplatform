import type { Metadata, Viewport } from "next";
import AppShell from "./AppShell";

export const metadata: Metadata = {
  title: "LET’S GO",
  applicationName: "LET’S GO",
  description: "Desafios esportivos, conquistas e comunidade. Uma nova era do esporte começa aqui.",
  appleWebApp: { title: "LET’S GO" },
  openGraph: { siteName: "LET’S GO", title: "LET’S GO", description: "Corra. Conquiste. Inspire." },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{ background: "#ffffff" }}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
