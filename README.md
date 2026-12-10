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
