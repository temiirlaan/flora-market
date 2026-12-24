#!/bin/sh
# Запуск в Docker/на хостинге: миграции → (по желанию) демо-данные → сайт.
# SEED_DEMO=true — при старте создать демо-магазины и аккаунты (повторно ничего не дублирует),
# а демо-фото скачать и обработать в фоне, чтобы сайт открылся сразу.
set -e
node scripts/migrate.mjs
if [ "$SEED_DEMO" = "true" ]; then
  npx tsx scripts/seed.ts
  (npx tsx scripts/demo-photos.ts || echo "Демо-фото не загрузились") &
fi
exec npx next start
