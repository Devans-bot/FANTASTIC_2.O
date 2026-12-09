import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Fantastic_2.O",
    template: "%s | Fantastic_2.O",
  },
  description: "ASIN order management platform",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("f2o-theme");var r=(t==="light"||t==="dark"||t==="sage"||t==="slate")?t:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",r);var fs=localStorage.getItem("f2o-font-size");if(fs==="sm"||fs==="md"||fs==="lg"){document.documentElement.setAttribute("data-font-size",fs);}else{document.documentElement.setAttribute("data-font-size","md");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
