import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import RecoilProvider from "@/components/providers/RecoilProvider";
import AuthProvider from "@/components/auth/AuthProvider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Deartintsanta Admin",
  description: "Deartintsanta 관리자 페이지",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* RichEditor 폰트 패밀리 드롭다운의 "Inter" 옵션과 이름이 일치해야 하므로
            next/font(해시된 family명)가 아닌 Google Fonts 링크로 로드한다 */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          disableTransitionOnChange
        >
          <RecoilProvider>
            <AuthProvider>{children}</AuthProvider>
            <Toaster />
          </RecoilProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
