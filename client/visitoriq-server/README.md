# VisitorIQ SQLite Analytics Server

Lightweight, zero-install Node.js 22.13+ / 24+ / 26+ REST API backed by built-in `node:sqlite` (`visitoriq.db`) for `32.237.64.93`.

## Features
- Stores event timestamps in UTC and never stores raw IP addresses.
- Tracks per-user logins, last login time, Mobile vs PC pages visited, button clicks, themes, and session details.
- Protects all `/api/visitoriq/admin/*` routes with `VISITORIQ_ADMIN_PASSWORD`, `crypto.timingSafeEqual`, brute-force rate limiting, and HMAC-SHA256 `HttpOnly; SameSite=Strict` cookies.
- Automatically sets `Secure` on cookies when behind HTTPS (`X-Forwarded-Proto: https`), and works over HTTP on `http://32.237.64.93` when `VISITORIQ_COOKIE_SECURE` is not forced to `true`.

## Run on Lightsail (`32.237.64.93`, Ubuntu 24.04)

1. Copy `visitoriq-server/` to `/opt/visitoriq-server` on your Lightsail server.
2. Start with Node 22.13+ (or Node 24/26):
   ```bash
   export PORT=3001
   export HOST=127.0.0.1
   export VISITORIQ_ADMIN_PASSWORD="choose-a-strong-password"
   export VISITORIQ_SESSION_SECRET="$(openssl rand -hex 32)"
   node /opt/visitoriq-server/server.mjs
   ```
3. Add these blocks inside your Nginx `server` block for `32.237.64.93`:
   ```nginx
   location /api/visitoriq/ {
       proxy_pass http://127.0.0.1:3001/api/visitoriq/;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   }

   location / {
       try_files $uri $uri/ /index.html;
   }
   ```
4. Reload Nginx (`sudo nginx -t && sudo systemctl reload nginx`) and open `http://32.237.64.93/admin`.
