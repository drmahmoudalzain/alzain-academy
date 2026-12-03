# Al-Zain Academy — Next.js

الواجهة الجديدة لأكاديمية آل الزين، مبنية على نفس تجربة منصة الزين الرقمية.

- الفرع الرسمي الجديد: `next`
- الفرع القديم: `main`
- Firebase: https://alzain-academy.web.app
- دليل المساعدين: `docs/00-ASSISTANT-HANDOFF.md`
- تصنيف الميزات: `docs/01-FEATURE-GAP.md`
- المهام: `docs/tasks/README.md`

## Stack

- Next.js 16.4.6 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- Lucide React
- Inter + IBM Plex Sans Arabic
- Supabase backend (Auth + Postgres + RLS + RPCs + Storage)
- Firebase Hosting (static export)

## Scripts

```bash
npm run dev
npm run build
npm run lint
```

## Deployment

The app is configured for static export:

```bash
npm run build
```

The output is generated in `out/`, ready for Firebase Hosting.

```bash
firebase deploy --only hosting
```

Add the Firebase project to `.firebaserc` before deploying.

## Migration status

- [x] Next.js project scaffold
- [x] Academy brand tokens
- [x] Arabic RTL layout and fonts
- [x] Static export + Firebase config
- [ ] Copy platform shell and UI components
- [ ] Supabase client and session handling
- [ ] Owner dashboard
- [ ] Users, staff, courses, lectures, students
- [ ] Teacher portal
- [ ] Student portal
- [ ] Library, publication review, AI assistant
- [ ] Cutover and production deployment
