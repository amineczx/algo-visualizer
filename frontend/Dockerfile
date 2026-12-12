# syntax=docker/dockerfile:1

# ---- build: compile the Angular application -------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app
# dependencies first, so that this layer is cached until the lockfile changes
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# ---- serve: static files + reverse proxy for /api ----------------------------------------
# unprivileged image: nginx runs as a non-root user and listens on 8080
FROM nginxinc/nginx-unprivileged:1.29-alpine
# templates are rendered with envsubst at startup (BACKEND_URL)
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
ENV BACKEND_URL=http://backend:8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
