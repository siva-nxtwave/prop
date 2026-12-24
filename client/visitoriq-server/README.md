# VisitorIQ SQLite Analytics Server

Lightweight, zero-install Node.js 22.13+ / 24+ / 26+ REST API backed by built-in `node:sqlite` (`visitoriq.db`) for `props.karthikeyantech.in`.

## Privacy & Security
- Stores event timestamps in UTC and never stores raw IP addresses.
- Reads approximate country/city only from reverse-proxy headers (`CF-IPCountry`, `X-Country-Code`, `X-Geo-Country`, `CF-IPCity`, `X-Geo-City`) when available.
- Protects all `/api/visitoriq/admin/*` routes with `VISITORIQ_ADMIN_PASSWORD`, `crypto.timingSafeEqual`, brute-force rate limiting, and HMAC-SHA256 `HttpOnly; SameSite=Strict` cookies.
- Automatically prunes events older than `retention_days` (default 30 days).

## Run on Lightsail (Ubuntu 24.04)

1. Copy `visitoriq-server/` to `/opt/visitoriq-server` on your Lightsail server.
2. Start with Node 22.13+ (or Node 24/26):
   ```bash
   export PORT=3001
   export HOST=127.0.0.1
   export VISITORIQ_ADMIN_PASSWORD="Sung"
   export VISITORIQ_SESSION_SECRET="$(openssl rand -hex 32)"
   node /opt/visitoriq-server/server.mjs
   ```
3. Add this block inside your existing HTTPS Nginx `server` block for `props.karthikeyantech.in`:
   ```nginx
   location /api/visitoriq/ {
       proxy_pass http://127.0.0.1:3001/api/visitoriq/;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   }
   ```
4. Reload Nginx (`sudo nginx -t && sudo systemctl reload nginx`) and open `https://props.karthikeyantech.in/admin`.
