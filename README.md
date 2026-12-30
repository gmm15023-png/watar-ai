# وَتَر | WATAR AI
من خيالك... إلى صوت تسمعه.

## المرحلة الأولى
الصفحة الرئيسية، استوديو التوليد من وصف أو كلمات، طبقة محركات قابلة للتغيير، وفحص تلقائي.
القادم: تحليل الصوت المرجعي، المحرر (WaveSurfer.js)، المكتبة والحسابات (Supabase).

## المفتاح
1. أنشئ حساباً في elevenlabs.io (قد تحتاج خدمة الموسيقى إلى خطة مدفوعة).
2. من Developers ثم API Keys أنشئ مفتاحاً.

## النشر على Vercel
استورد المستودع من vercel.com، وأضف في Environment Variables المتغيرين `ELEVENLABS_API_KEY` و `STUDIO_PASSCODE`، ثم Deploy.

## محلياً
انسخ `.env.example` إلى `.env.local` ثم `npm install && npm run dev`.
