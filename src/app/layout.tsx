import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";
import "@/styles/globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  applicationName: "Consola de integração",
  title: {
    default: `Consola de integração · ${env.NEXT_PUBLIC_ENVIRONMENT_LABEL}`,
    template: `%s · Consola ${env.NEXT_PUBLIC_ENVIRONMENT_LABEL}`,
  },
  description: "Ferramenta interna das equipas das apps de cliente e de motorista",
  // Internal tool behind basic_auth: never indexed
  robots: { index: false, follow: false },
  icons: {
    icon: [{ url: "/icons/topronto.svg?v=2", type: "image/svg+xml" }, { url: "/favicon.ico?v=2" }],
    shortcut: "/icons/topronto.svg?v=2",
    apple: "/icons/topronto.svg?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" className={cn("h-full antialiased", inter.variable)} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
