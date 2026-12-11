import "./globals.css";
export const metadata = {
  title: "Wax / Sync — Beatmatch by ear",
  description:
    "Learn traditional vinyl beatmatching with an interactive two-deck practice lab.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
