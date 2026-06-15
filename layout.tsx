import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FloatingControls from "@/components/FloatingControls";

export const metadata: Metadata = {
  title: "Think Do Creative Studio | Premium Photography & Creative Design",
  description: "Think Do Creative Studio is a luxury creative media agency founded by Praveen, specializing in professional photography, cinematic videography, branding, and content creation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{ paddingTop: '80px', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Navbar />
        <main style={{ flex: 1 }}>
          {children}
        </main>
        <Footer />
        <FloatingControls />
      </body>
    </html>
  );
}
