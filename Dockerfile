# yt-preview — Docker image
# Multi-stage: build the React app, then run a slim runtime with node + yt-dlp.
# The /yt backend needs yt-dlp (Python) for real YouTube search.

# ── Build stage ───────────────────────────────────────────────
FROM node:20-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ── Runtime stage ─────────────────────────────────────────────
FROM node:20-slim

WORKDIR /app
ENV PORT=8733

# yt-dlp for the /yt backend (YouTube search without API key)
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 python3-pip && \
    rm -rf /var/lib/apt/lists/* && \
    python3 -m pip install --break-system-packages yt-dlp

COPY server.js ./server.js
COPY --from=build /app/dist/ ./dist/

EXPOSE 8733

CMD ["node", "server.js"]
