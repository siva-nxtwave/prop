# Static Frontend Deployment Guide

Because the entire experience is **100% frontend** (no backend server or database needed), you can deploy `client/dist` for free on any static hosting provider.

---

## Vercel (Recommended)

A root [vercel.json](./vercel.json) is included, so deploying from the repository root works automatically without changing Root Directory settings:

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in **Vercel** (keep Root Directory as `.` — `vercel.json` automatically runs `npm install --prefix client`, `npm run build --prefix client`, and serves `client/dist`).
3. Optional Environment Variables in Vercel (if you prefer configuring via env instead of editing `client/src/config/letterConfig.js`):
   - `VITE_ACCEPTED_NAME` (e.g. `Siva`)
   - `VITE_DISPLAY_NAME` (e.g. `Siva`)
   - `VITE_WHATSAPP_NUMBER` (e.g. `919360478741`)
   - `VITE_WHATSAPP_MESSAGE`
4. Deploy!

---

## Netlify

1. Connect the repository in **Netlify**:
   - **Base directory**: `client`
   - **Build command**: `npm run build`
   - **Publish directory**: `client/dist`
2. Add optional `VITE_*` environment variables if desired, then deploy.

---

## Cloudflare Pages

- **Root directory**: `client`
- **Build command**: `npm run build`
- **Build output directory**: `dist`

---

## GitHub Pages / Any Static Web Server

Run locally:
```bash
npm run build
```
Upload the contents of `client/dist/` to any static host, S3 bucket, or Nginx server.
