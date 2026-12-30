import "./globals.css";
export const metadata = { title: "وَتَر | WATAR AI", description: "من خيالك... إلى صوت تسمعه" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="ar" dir="rtl"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=IBM+Plex+Sans+Arabic:wght@400;600&display=swap" /></head>
    <body><div className="max-w-3xl mx-auto p-5">{children}</div></body></html>);
}
