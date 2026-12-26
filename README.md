# EngliAli yangilash serveri

1. github.com → New repository (Private bo'lsa ham bo'ladi) → "Add file → Upload files": server.js, package.json, .gitignore, README.md.
2. railway.com → New Project → Deploy from GitHub repo → shu repo.
3. Volume yarating (loyiha oynasida o'ng tugma / bosib turish yoki Command Palette) va servisga ulang. Mount path: /data
   Volume bo'lmasa, har qayta ishga tushganda APK o'chib ketadi.
4. Servis → Variables: ADMIN_KEY = o'zingiz o'ylagan uzun maxfiy so'z (kamida 12 belgi, faqat lotin harf va raqam).
5. Servis → Settings → Networking → Generate Domain. Chiqqan https manzilni oling.
6. Ilovada app/src/main/assets/update.js faylining 1-qatoriga shu manzilni yozing va versionCode ni tekshirib, qayta yig'ing.
7. Ilovada: Profil → Sozlamalar → Dasturchi → ADMIN_KEY ni kiriting.

Har yangilanishda: app/module.toml da versionCode ni 1 ga oshiring, Code Assist'da yig'ib o'rnating, ilovani oching → "Yuklaysizmi?" → Ha.
ADMIN_KEY ni hech kimga bermang va kodga yozmang.
