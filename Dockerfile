# Сборка
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx next build

# Запуск
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 STORAGE_DIR=/data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/.next ./.next
COPY public ./public
COPY next.config.ts tsconfig.json drizzle.config.ts ./
COPY drizzle ./drizzle
COPY scripts ./scripts
COPY src ./src
# Папку /data подключайте томом (docker-compose: uploads, Railway: Volume). Инструкцию VOLUME не используем — Railway её не принимает.
EXPOSE 3000
CMD ["sh", "scripts/start.sh"]
