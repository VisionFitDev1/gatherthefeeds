# Fit Feed (gatherthefeeds)

Mobile web demo of Fit Feed: real workout posts from TikTok, Instagram and YouTube turned into plans you can follow.

Core flow: setup (time + equipment) → Today's plans → plan detail → workout → done → caught up.

Data: 11 curated plans bundled in `src/data/plans.json` (from Rob's Drive folder, sourced via Oriane). Thumbnails and avatars are in `public/assets`. No backend.

```sh
npm install
npm run dev      # local dev
npm run build    # static build in dist/
npm run preview  # serve the build
```

On a laptop the app is shown inside a phone frame; on a phone it fills the screen.
