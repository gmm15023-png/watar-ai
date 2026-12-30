# وَتَر | WATAR AI
من خيالك... إلى صوت تسمعه.

## المرحلة الأولى
الصفحة الرئيسية، استوديو التوليد من وصف أو كلمات، طبقة محركات قابلة للتغيير، وفحص تلقائي.

## المرحلة الثانية
المكتبة والحسابات: دخول برابط بريدي، حفظ، تشغيل، تنزيل، إعادة تعديل، حذف.
## دقة الإنشاد العربي
عند كتابة كلمات تُرسل إلى `music_v2_5` كخطة مقاطع (`composition_plan`) سطراً سطراً، مع لهجة النطق. التشكيل يساعد، والنتيجة تحتاج مراجعة بالأذن.

## المرحلة الثالثة
تحليل تقديري للمقطع المرجعي داخل المتصفح (`lib/analyze.ts`)، ومحرر بـ WaveSurfer.js مع تصدير WAV.


### إعداد Supabase
1. أنشئ مشروعاً في supabase.com.
2. انسخ محتوى `supabase/schema.sql` إلى SQL Editor ونفّذه.
3. من إعدادات المشروع انسخ Project URL ومفتاح anon (أو publishable) إلى المتغيرين `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` في Vercel، ثم أعد النشر.
4. في Authentication ثم URL Configuration ضع رابط موقعك في Site URL، وأضف `رابط-موقعك/library` في Redirect URLs.

## المفتاح
1. أنشئ حساباً في elevenlabs.io (قد تحتاج خدمة الموسيقى إلى خطة مدفوعة).
2. من Developers ثم API Keys أنشئ مفتاحاً.

## النشر على Vercel
استورد المستودع من vercel.com، وأضف في Environment Variables المتغيرين `ELEVENLABS_API_KEY` و `STUDIO_PASSCODE`، ثم Deploy.

## محلياً
انسخ `.env.example` إلى `.env.local` ثم `npm install && npm run dev`.
