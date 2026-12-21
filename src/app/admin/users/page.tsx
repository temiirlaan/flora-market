import { desc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { PageTitle } from "@/components/Shell";
import { CreateUserForm, UserControls } from "@/components/AdminForms";

export const metadata = { title: "Пользователи" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await getUser();
  const q = ((await searchParams).q ?? "").trim();
  const list = await db.select().from(users)
    .where(q ? or(ilike(users.email, `%${q}%`), ilike(users.name, `%${q}%`)) : undefined)
    .orderBy(desc(users.createdAt)).limit(200);
  return (
    <>
      <PageTitle actions={<form><input name="q" defaultValue={q} className="input w-64" placeholder="Поиск по имени или почте" aria-label="Поиск" /></form>} hint="Роли: покупатель, магазин, администратор. Блокировка сразу завершает все сессии пользователя.">Пользователи</PageTitle>
      <h2 className="mb-2 font-bold">Новый пользователь</h2>
      <CreateUserForm />
      <section className="panel mt-6 overflow-x-auto p-2">
        <table className="table">
          <thead><tr><th>Имя</th><th>Почта</th><th>Телефон</th><th>Создан</th><th>Роль и доступ</th></tr></thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} className={u.isBlocked ? "opacity-60" : ""}>
                <td className="font-semibold">{u.name}{u.isBlocked && <span className="badge badge-bad ml-2">Заблокирован</span>}</td>
                <td>{u.email}</td><td>{u.phone ?? "—"}</td>
                <td>{u.createdAt.toLocaleDateString("ru-RU")}</td>
                <td><UserControls id={u.id} role={u.role} isBlocked={u.isBlocked} self={u.id === me?.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
