import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLang } from "@/lib/i18n/server";
import { DICTS } from "@/lib/i18n/dict";
import { APP_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = DICTS[await getLang()];
  return {
    title: { default: `${APP_NAME} — ${t.appTagline}`, template: `%s · ${APP_NAME}` },
    description: t.footer.about,
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={await getLang()}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
