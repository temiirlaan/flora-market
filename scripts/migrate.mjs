// Применяет миграции из папки drizzle/. Работает и в Docker-образе (без tsx).
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
for (let i = 0; i < 30; i++) {
  try { await pool.query("select 1"); break; } catch { console.log("Жду базу…"); await new Promise((r) => setTimeout(r, 1000)); }
}
await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
console.log("Миграции применены");
await pool.end();
