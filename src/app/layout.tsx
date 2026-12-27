import type { Metadata } from "next";
import { Alexandria, Montserrat, Nunito } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { LocaleProvider } from "@/components/shell/LocaleProvider";
import { ToastProvider } from "@/components/ds/Toast";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// Free stand-in for GE SS Two (the Figma font). GE SS Two wins when installed.
const arabic = Alexandria({
  variable: "--font-ar-fallback",
  subsets: ["arabic", "latin"],
  weight: ["300", "500", "700"],
});

// Topbar user name uses Montserrat in Figma.
const latin = Montserrat({
  variable: "--font-en-fallback",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// English UI font.
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

/** Applies a saved English choice before the first paint, so the page does not flash in Arabic. */
const localeScript = `try{if(localStorage.getItem("teddynest:locale")==="en"){var d=document.documentElement;d.lang="en";d.dir="ltr";d.setAttribute("data-pending","")}}catch(e){}`;

export const metadata: Metadata = {
  title: "TeddyNest | تيدي نست",
  description: "نظام إدارة الحضانة · Nursery management",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${arabic.variable} ${latin.variable} ${nunito.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
      </head>
      <body>
        <StoreProvider>
          <LocaleProvider>
            <ToastProvider>
              <AppShell>{children}</AppShell>
            </ToastProvider>
          </LocaleProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
