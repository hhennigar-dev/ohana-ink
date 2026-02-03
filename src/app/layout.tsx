import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Ohana Ink - AI-Powered Document Writing",
    description: "Write beautiful documents with AI assistance. Reference your knowledge and let Inky help you craft the perfect text.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
