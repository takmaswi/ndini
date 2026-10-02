import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Source_Serif_4, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { t } from "@/i18n";
import { previewEnabled } from "@/lib/preview";

const atkinson = Atkinson_Hyperlegible({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-atkinson",
  display: "swap",
});
const editorial = Source_Serif_4({subsets:["latin"],variable:"--font-editorial",display:"swap"});
const ui = Source_Sans_3({subsets:["latin"],variable:"--font-ui",display:"swap"});

export const metadata: Metadata = {
  title: { default: t("app.name"), template: `%s | ${t("app.name")}` },
  description: t("app.tagline"),
  applicationName: t("app.name"),
  appleWebApp: { capable: true, title: t("app.name"), statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: previewEnabled ? "/icons/demo-icon-192.png" : "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: previewEnabled ? "/icons/demo-icon.svg" : "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: previewEnabled ? "/icons/demo-apple-touch-icon.png" : "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: previewEnabled ? "#642b38" : [
    { media: "(prefers-color-scheme: light)", color: "#0e5b58" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1719" },
  ],
  width: "device-width",
  initialScale: 1,
};

// Applies the saved theme before paint so there is no flash.
const themeScript = `try{var m=localStorage.getItem('ndini.theme');if(m==='dark'||m==='light'){document.documentElement.dataset.theme=m}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${atkinson.variable} ${editorial.variable} ${ui.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
