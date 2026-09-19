import type { Metadata } from "next";
import LocalFont from "next/font/local";
import "./globals.css";
import { LenisProvider } from "@/components/lenis-provider";

const nohemi = LocalFont({
  src: "../public/fonts/Nohemi-Regular-BF6a4e01a26b011.ttf",
  variable: "--font-nohemi",
  weight: "400",
});

const nohemiMedium = LocalFont({
  src: "../public/fonts/Nohemi-Medium-BF6a4e01a26b011.ttf",
  variable: "--font-nohemi-medium",
  weight: "500",
});

const rubik = LocalFont({
  src: "../public/fonts/Rubik-VariableFont_wght.ttf",
  variable: "--font-rubik",
  weight: "100 900",
});

const rubikItalic = LocalFont({
  src: "../public/fonts/Rubik-Italic-VariableFont_wght.ttf",
  variable: "--font-rubik-italic",
  weight: "100 900",
  style: "italic",
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${nohemi.variable} ${nohemiMedium.variable} ${rubik.variable} ${rubikItalic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-body">
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
