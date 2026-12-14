# SmartBiznes ERP

**SmartBiznes ERP** — Magazin (POS), Oshxona (KDS), Omborxona, Buxgalteriya, Xodimlar boshqaruvi hamda majburiy **Face ID** va rolga asoslangan (**RBAC**) biznes boshqaruv tizimi.

## Ilova haqida

- **Ilova nomi:** SmartBiznes ERP
- **Ishlab chiqarilgan sana:** 2026-yil 9-dekabr
- **Muallif / Yaratuvchi:** Abubakr Nigmatullayev
- **Aloqa:** abubakrnigmatullayev56@gmail.com
- **Litsenziya:** Ochiq kodli (Public)

## Rollar va Boshlang'ich Kirish

Barcha boshlang'ich hisoblar **0** ma'lumot bilan ishga tushadi:

- **Admin** — Login: `admin` | Parol: `1234`
- **Kassir** — Login: `kassir` | Parol: `1234`
- **Omborxonachi** — Login: `ombor` | Parol: `1234`
- **Oshpaz** — Login: `oshpaz` | Parol: `1234`

## Ishga tushirish

```bash
npm install
npm run dev
```

Ishlab chiqarish (Production) yig'ish:

```bash
npm run build
npm start
```

## GitHub, Vercel va Netlify ga joylash

1. GitHub'da **SmartBiznes-ERP** nomli **Public (Ochiq)** repository yarating va loyihani yuklang:
   ```bash
   git init
   git add .
   git commit -m "SmartBiznes ERP"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/SmartBiznes-ERP.git
   git push -u origin main
   ```
2. **Vercel:** `vercel.com` -> *Add New Project* -> `SmartBiznes-ERP` repositoriyasini tanlang -> *Deploy*.
3. **Netlify:** `app.netlify.com` -> *Add new site* -> *Import an existing project* -> `SmartBiznes-ERP` repositoriyasini tanlang -> *Deploy*.
4. **Firebase domenni ruxsat berish:** Vercel yoki Netlify domeningizni (masalan, `smartbiznes-erp.vercel.app`) Firebase Console → **Authentication** → **Settings** → **Authorized domains** ro'yxatiga qo'shing, aks holda Google bilan kirish `auth/unauthorized-domain` xatosini beradi.

## Android APK va Telefonga O'rnatish (PWA)

SmartBiznes ERP to'liq **PWA** sifatida tayyorlangan — uni to'g'ridan-to'g'ri telefonga dastur sifatida o'rnatish yoki bitta fayl (`.apk`) qilib boshqalarga ulashish mumkin:

1. **Telefonga to'g'ridan-to'g'ri o'rnatish:** `https://smartbiznes-erp.vercel.app` manzilini Android Chrome yoki iOS Safari'da oching va ilova ichidagi **"Ilovani telefonga o'rnatish"** tugmasini (yoki brauzer menyusidan *Add to Home Screen*) bosing.
2. **Ulashiladigan `.apk` fayl yasash:**
   - Yangilangan kodni GitHub/Vercel'ga yuklang.
   - `https://www.pwabuilder.com` saytini ochib, `https://smartbiznes-erp.vercel.app` manzilini kiriting.
   - **Package for stores → Android → Generate Package** tugmasini bosing. Yuklab olingan arxiv ichida tayyor **`.apk`** fayl bo'ladi — uni Telegram yoki istalgan joy orqali boshqa odamga yuborib o'rnatish mumkin.

