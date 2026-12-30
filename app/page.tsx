import Link from "next/link";
export default function Home() {
  return (<main className="space-y-8 text-center">
    <p className="text-gold tracking-widest" dir="ltr">WATAR AI</p>
    <h1 className="text-5xl leading-relaxed">من خيالك... إلى صوت تسمعه</h1>
    <div className="wave" aria-hidden>{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 9) * -0.2}s` }} />)}</div>
    <Link href="/studio" className="btn">ابدأ الإبداع</Link>
    <p><Link href="/library" className="text-gold">مكتبة أعمالي</Link></p>
    <p className="flex justify-center gap-6 text-gold"><Link href="/analyze">استلهم من مقطع</Link><Link href="/editor">المحرر الصوتي</Link></p>
    <div className="grid sm:grid-cols-2 gap-4 text-right">
      <Link href="/studio?mode=imagine" className="glass"><h2 className="text-2xl text-gold">من خيالك</h2><p>صف الصوت الذي تتخيله.</p></Link>
      <Link href="/studio?mode=lyrics" className="glass"><h2 className="text-2xl text-gold">من كلماتك</h2><p>اكتب النشيد واختر أداءه.</p></Link>
    </div>
  </main>);
}
