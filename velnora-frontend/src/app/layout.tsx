import type { Metadata } from "next";
import "./globals.css";
import "./brand-theme.css";
import "./workspace-layout.css";

export const metadata: Metadata = {
  title: "VELNORA | Data-Driven Creativity",
  description:
    "VELNORA is a modern marketing and creative agency that combines data-driven strategy with purposeful creativity to help businesses build their presence and grow.",
  keywords: "VELNORA, marketing agency, creative agency, data-driven strategy, SEO, web design, digital marketing, brand growth",
  openGraph: {
    title: "VELNORA | Data-Driven Creativity",
    description: "VELNORA is a modern marketing and creative agency that combines data-driven strategy with purposeful creativity to help businesses build their presence and grow.",
    url: "https://velnora.studio",
    siteName: "VELNORA",
    type: "website",
  },
};

import SmoothScroll from "@/components/SmoothScroll";
import CustomCursor from "@/components/CustomCursor";
import BetterStackSentry from "@/components/BetterStackSentry";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full scroll-smooth" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#0A2A2F" />
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('velnora_theme');
                  var isLight = false;
                  if (saved) {
                    isLight = (saved === 'light' || saved === 'daylight');
                  }

                  if (isLight) {
                    document.documentElement.classList.add('light-theme', 'light');
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.remove('light-theme', 'light');
                    document.documentElement.classList.add('dark');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full antialiased transition-colors duration-200" style={{ fontFamily: "'Inter', sans-serif" }} suppressHydrationWarning>
        <BetterStackSentry />
        <CustomCursor />
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
