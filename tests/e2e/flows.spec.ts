import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { readdirSync } from "node:fs";
import { addDays, almatyDay } from "../../src/lib/delivery";

const run = Date.now().toString(36);
const customer = { name: "Тест", email: `client-${run}@test.kz`, phone: "+7 701 555 55 55", password: "Client12345" };

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Почта").fill(email);
  await page.getByLabel("Пароль").fill(password);
  await page.getByRole("button", { name: "Войти" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}
async function logout(page: Page) {
  await page.getByRole("button", { name: "Выйти" }).click();
  await page.waitForURL("/");
}

test.describe.serial("Покупатель → магазин → отзыв", () => {
  let orderNo = "";

  test("покупатель собирает заказ из готового и изменённого букета", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/register");
    await page.getByLabel("Имя").fill(customer.name);
    await page.getByLabel("Телефон").fill(customer.phone);
    await page.getByLabel("Почта").fill(customer.email);
    await page.getByLabel("Пароль").fill(customer.password);
    await page.getByRole("button", { name: "Создать аккаунт" }).click();
    await page.waitForURL("/");

    await page.goto("/s/orange");
    await page.getByRole("button", { name: /Нежность/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Пион розовый × 5")).toBeVisible();
    await dialog.getByRole("button", { name: "Добавить в корзину" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("link", { name: /Корзина, 1/ })).toBeVisible();

    await page.getByRole("button", { name: /Весна/ }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Изменить в конструкторе" }).click();
    await page.waitForURL(/\/build\?from=/);
    const tulips = page.getByRole("textbox", { name: "Тюльпан розовый" });
    await expect(tulips).toHaveValue("11");
    await expect(page.getByText("Готовый букет «Весна»")).toBeVisible();
    await page.getByRole("group", { name: "Количество: Тюльпан розовый" }).getByRole("button", { name: "Добавить один" }).click();
    await expect(tulips).toHaveValue("12");
    await expect(page.getByText("Готовый букет «Весна»")).toBeHidden();
    await page.getByRole("button", { name: "В корзину" }).click();
    await page.waitForURL(/\/cart/);
    await expect(page.getByText("Весна, изменённый")).toBeVisible();
    await expect(page.getByText("Тюльпан розовый × 12")).toBeVisible();

    await page.getByRole("link", { name: "Перейти к оформлению" }).click();
    await page.getByLabel("Адрес доставки").fill("Алматы, ул. Тестовая, 1, кв. 2");
    await page.getByRole("button", { name: "Подтвердить заказ" }).click();
    await page.waitForURL(/\/account\?placed=1/);
    await expect(page.getByText("Заказ отправлен в магазин.")).toBeVisible();
    const h = await page.getByRole("heading", { name: /Заказ №\d+/ }).first().textContent();
    orderNo = h!.match(/\d+/)![0];
    await expect(page.getByText("Новый").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Корзина, 0/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("магазин видит картинку и состав и ведёт заказ до доставки", async ({ page }) => {
    await login(page, "orange@flora.kz", "Shop12345");
    await page.waitForURL("/panel");
    const card = page.locator("article").filter({ has: page.getByRole("heading", { name: `№${orderNo}`, exact: true }) });
    await expect(card).toBeVisible();
    await expect(card.getByText("Тюльпан розовый × 12")).toBeVisible();
    await expect(card.getByAltText("Макет: Весна, изменённый")).toBeVisible();
    await expect(card.getByAltText("Макет: Нежность")).toBeVisible();
    const steps: [string, string][] = [["Принять заказ", "Принят"], ["Начать сборку", "Собирается"], ["Передать курьеру", "Доставляется"], ["Заказ доставлен", "Выполнен"]];
    for (const [i, [step, status]] of steps.entries()) {
      await page.goto("/panel?tab=" + (i === 0 ? "new" : "work"));
      const c = page.locator("article").filter({ has: page.getByRole("heading", { name: `№${orderNo}`, exact: true }) });
      await c.getByRole("button", { name: step }).click();
      await expect(c.getByRole("button", { name: step })).toBeHidden();
      await page.goto("/panel?tab=" + (status === "Выполнен" ? "done" : "work"));
      await expect(page.locator("article").filter({ has: page.getByRole("heading", { name: `№${orderNo}`, exact: true }) }).getByText(status, { exact: true })).toBeVisible();
    }
  });

  test("покупатель оставляет отзыв", async ({ page }) => {
    await login(page, customer.email, customer.password);
    await page.goto("/account");
    const card = page.locator("article").filter({ has: page.getByRole("heading", { name: `Заказ №${orderNo}`, exact: true }) });
    await expect(card.getByText("Выполнен")).toBeVisible();
    await card.getByRole("radio", { name: "5 из 5" }).click();
    await card.getByPlaceholder("Что понравилось").fill(`Букет как на картинке ${run}`);
    await card.getByRole("button", { name: "Отправить отзыв" }).click();
    await expect(card.getByText("Ваша оценка:")).toBeVisible();
    await page.goto("/s/orange");
    await expect(page.getByText(`Букет как на картинке ${run}`)).toBeVisible();
  });

  test("покупатель пишет в поддержку по заказу, админ отвечает", async ({ page }) => {
    await login(page, customer.email, customer.password);
    await page.goto("/account");
    const card = page.locator("article").filter({ has: page.getByRole("heading", { name: `Заказ №${orderNo}`, exact: true }) });
    await card.getByRole("link", { name: "Помощь с заказом" }).click();
    await expect(page.getByLabel("Какой заказ")).toHaveValue(/.+/);
    await expect(page.getByLabel("Какой заказ").locator("option:checked")).toContainText(`№${orderNo}`);
    await page.getByLabel("Сообщение").fill(`Курьер опоздал ${run}`);
    await page.getByRole("button", { name: "Отправить" }).click();
    await expect(page.getByText("Обращение отправлено")).toBeVisible();
    const ticketUrl = page.url().split("?")[0];
    await logout(page);

    // другой покупатель не видит чужое обращение
    await login(page, "client@flora.kz", "Client12345");
    const res = await page.goto(ticketUrl);
    expect(res?.status()).toBe(404);
    await page.goto("/");
    await logout(page);

    await login(page, "admin@flora.kz", "Admin12345");
    await page.goto("/admin/support");
    await page.getByRole("row", { name: new RegExp(customer.email) }).getByRole("link").first().click();
    await expect(page.getByText(`Курьер опоздал ${run}`)).toBeVisible();
    await page.getByPlaceholder("Ответ покупателю").fill(`Разобрались, извините ${run}`);
    await page.getByRole("button", { name: "Ответить покупателю" }).click();
    await expect(page.getByText(`Разобрались, извините ${run}`)).toBeVisible();
    await page.goto("/");
    await logout(page);

    await login(page, customer.email, customer.password);
    await page.goto(ticketUrl);
    await expect(page.getByText(`Разобрались, извините ${run}`)).toBeVisible();
    await expect(page.getByText("Есть ответ")).toBeVisible();
  });

  test("магазин добавляет открытку, покупатель заказывает её с текстом", async ({ page }) => {
    const pc = `Открытка ${run}`;
    await login(page, "orange@flora.kz", "Shop12345");
    await page.goto("/panel/postcards");
    await page.getByRole("button", { name: "+ Добавить открытку" }).click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Добавить открытку", exact: true }) });
    await form.getByLabel("Название").fill(pc);
    await form.getByLabel("Цена, ₸ (0 — бесплатно)").fill("500");
    await form.getByRole("button", { name: "Добавить открытку", exact: true }).click();
    await expect(page.locator(`input[value="${pc}"]`)).toBeVisible();
    await page.goto("/");
    await logout(page);

    await login(page, customer.email, customer.password);
    await page.goto("/s/orange");
    await page.getByRole("button", { name: /Нежность/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Добавить в корзину" }).click();
    await page.goto("/checkout");
    const totalBefore = Number((await page.locator("aside").getByText(/₸/).last().textContent())!.replace(/\D/g, ""));
    await page.getByRole("button", { name: new RegExp(pc) }).click();
    await page.getByLabel("Текст открытки").fill(`С днём рождения, мама! ${run}`);
    await expect(page.locator("aside").getByText(`Открытка: ${pc}`)).toBeVisible();
    const totalAfter = Number((await page.locator("aside").getByText(/₸/).last().textContent())!.replace(/\D/g, ""));
    expect(totalAfter - totalBefore).toBe(500);
    await page.getByLabel("Адрес доставки").fill("Алматы, ул. Тестовая, 3");
    await page.getByRole("button", { name: "Подтвердить заказ" }).click();
    await page.waitForURL(/\/account\?placed=1/);
    const card = page.locator("article").first();
    await expect(card.getByText(`Открытка: ${pc}`)).toBeVisible();
    const no = (await card.getByRole("heading", { name: /Заказ №\d+/ }).textContent())!.match(/\d+/)![0];
    await page.goto("/");
    await logout(page);

    await login(page, "orange@flora.kz", "Shop12345");
    await page.waitForURL("/panel");
    const order = page.locator("article").filter({ has: page.getByRole("heading", { name: `№${no}`, exact: true }) });
    await expect(order.getByText(pc)).toBeVisible();
    await expect(order.getByText(`«С днём рождения, мама! ${run}»`)).toBeVisible();
  });
});

test.describe.serial("Кондитерская", () => {
  let no = "";

  test("покупатель собирает торт из ярусов с аксессуарами и открыткой", async ({ page }) => {
    await login(page, "client@flora.kz", "Client12345");
    await page.goto("/c/cakes");
    await page.getByRole("link", { name: /Сладкий дом/ }).click();
    await page.getByRole("link", { name: "Собрать свой торт" }).click();
    await page.waitForURL(/\/build/);
    const price = async () => Number((await page.locator(".fixed").getByText(/^[\d\s]+₸$/).textContent())!.replace(/\D/g, ""));
    const one = await price();
    await page.getByRole("button", { name: "+ Добавить ярус" }).click();
    await expect(page.getByRole("listitem", { name: "Ярус 1" })).toBeVisible();
    const two = await price();
    expect(two).toBeGreaterThan(one);
    await page.getByLabel("Начинка").first().selectOption({ index: 2 });
    await page.getByRole("button", { name: /Свежие ягоды/ }).click();
    await page.getByLabel("Надпись на торте").fill(`Ура ${run}`);
    await page.getByRole("button", { name: /Белая с окном/ }).click();
    await page.getByRole("group", { name: "Количество: Мишка с бантом" }).getByRole("button", { name: "Добавить один" }).click();
    await page.getByRole("group", { name: "Количество: Шар хром, золото" }).getByRole("textbox").fill("3");
    await page.getByRole("button", { name: /С сердцем/ }).click();
    const total = await price();
    await page.getByRole("button", { name: "В корзину" }).click();
    await page.waitForURL(/\/cart/);
    await expect(page.getByText("Свой торт")).toBeVisible();
    await expect(page.getByText("Шар хром, золото × 3")).toBeVisible();

    await page.goto("/checkout");
    await expect(page.locator("aside").getByText("Открытка: С сердцем")).toBeVisible();
    await page.getByLabel("Адрес доставки").fill("Алматы, ул. Тортовая, 5");
    await page.getByRole("button", { name: "Подтвердить заказ" }).click();
    await page.waitForURL(/\/account\?placed=1/);
    const card = page.locator("article").first();
    no = (await card.getByRole("heading", { name: /Заказ №\d+/ }).textContent())!.match(/\d+/)![0];
    // сервер насчитал за торт столько же, сколько показал конструктор
    expect((await card.textContent())!.replace(/\s/g, "")).toContain(`${total}₸`);
  });

  test("кондитерская видит ярусы, надпись и аксессуары, товары видны в каталоге", async ({ page }) => {
    await login(page, "sladkiy@flora.kz", "Shop12345");
    await page.waitForURL("/panel");
    const order = page.locator("article").filter({ has: page.getByRole("heading", { name: `№${no}`, exact: true }) });
    await expect(order.getByText(/Ярус 1 \(нижний\)/)).toBeVisible();
    await expect(order.getByText(/Ярус 2/)).toBeVisible();
    await expect(order.getByText(`Надпись: «Ура ${run}»`)).toBeVisible();
    await expect(order.getByText("Упаковка торта: Белая с окном")).toBeVisible();
    await expect(order.getByText("Мишка с бантом × 1")).toBeVisible();
    await expect(order.getByAltText("Макет: Свой торт")).toBeVisible();
    await page.goto("/panel/catalog");
    await expect(page.locator('input[value="Шар хром, золото"]')).toBeVisible();
  });
});

test.describe.serial("Админ и новый магазин", () => {
  const owner = { email: `owner-${run}@test.kz`, password: "Owner12345" };
  const shopName = `Тест ${run}`;

  test("права доступа по ролям", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
    await page.goto("/panel");
    await expect(page).toHaveURL(/\/login/);
    await login(page, "client@flora.kz", "Client12345");
    await page.goto("/admin");
    await expect(page).toHaveURL("/");
    await page.goto("/panel");
    await expect(page).toHaveURL("/");
  });

  test("админ создаёт владельца и магазин, магазин загружает фото, админ одобряет", async ({ page }) => {
    await login(page, "admin@flora.kz", "Admin12345");
    await page.waitForURL("/admin");
    await expect(page.getByText("Заказов за 30 дней")).toBeVisible();

    await page.goto("/admin/users");
    const form = page.locator("form", { has: page.getByRole("button", { name: "Создать" }) });
    await form.getByLabel("Имя").fill("Владелец");
    await form.getByLabel("Почта (логин)").fill(owner.email);
    await form.getByLabel("Пароль", { exact: true }).fill(owner.password);
    await form.locator('select[name="role"]').selectOption("shop");
    await form.getByRole("button", { name: "Создать" }).click();
    await expect(page.getByText(`Пользователь ${owner.email} создан`)).toBeVisible();

    await page.goto("/admin/shops");
    await page.getByText("+ Подключить магазин вручную").click();
    await page.getByLabel("Название").fill(shopName);
    await page.getByLabel("Почта владельца").fill(owner.email);
    await page.getByLabel("Адрес").fill("Алматы, ул. Проверочная, 5");
    await page.getByRole("button", { name: "Создать магазин" }).click();
    await expect(page.getByText(`Магазин «${shopName}» создан`)).toBeVisible();
    await logout(page);

    await login(page, owner.email, owner.password);
    await page.goto("/panel/catalog");
    await page.getByRole("button", { name: "+ Добавить цветок" }).click();
    const add = page.locator("form", { has: page.getByRole("button", { name: "Добавить", exact: true }) });
    await add.getByLabel("Название").fill("Роза тестовая");
    await add.getByLabel("Цена, ₸").fill("777");
    await add.getByRole("button", { name: "Добавить", exact: true }).click();
    await expect(add.getByText("Добавлено")).toBeVisible();

    const row = page.locator("form", { has: page.locator('input[value="Роза тестовая"]') });
    const demo = path.resolve("storage/demo-cache");
    const file = readdirSync(demo).find((f) => f.startsWith("photo-1644063097719"))!;
    await row.locator('input[type="file"]').setInputFiles(path.join(demo, file));
    await expect(row.getByText("На модерации")).toBeVisible({ timeout: 90_000 });
    await logout(page);

    await login(page, "admin@flora.kz", "Admin12345");
    await page.goto("/admin/moderation");
    const fig = page.locator("figure", { hasText: "Роза тестовая" });
    await fig.getByRole("button", { name: "Одобрить" }).click();
    await expect(fig).toBeHidden();
  });

  test("фото нового цветка появляется в конструкторе", async ({ page }) => {
    await page.goto("/c/flowers");
    await page.getByRole("link", { name: new RegExp(shopName) }).click();
    await page.getByRole("link", { name: "Создать свой букет" }).click();
    const img = page.locator("li", { hasText: "Роза тестовая" }).locator("img");
    await expect(img).toBeVisible();
    await page.getByRole("button", { name: "Добавить один" }).first().click();
    await expect(page.getByText("777 ₸").last()).toBeVisible();
  });

  test("магазин оплачивает тариф, админ подтверждает, магазин поднимается в каталоге", async ({ page }) => {
    await login(page, owner.email, owner.password);
    await page.goto("/panel/plan");
    await expect(page.getByText(/Бесплатный месяц до/)).toBeVisible();
    await page.getByRole("radio", { name: "Макс" }).check({ force: true });
    await page.getByRole("button", { name: "Я оплатил" }).click();
    await expect(page.getByText(/Проверяем оплату: тариф «Макс»/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Я оплатил" })).toBeHidden();
    await page.goto("/admin/payments"); // магазину сюда нельзя
    await expect(page).toHaveURL("/");
    await logout(page);

    await login(page, "admin@flora.kz", "Admin12345");
    await page.goto("/admin/payments");
    const row = page.getByRole("row").filter({ hasText: shopName });
    await expect(row.getByText("На проверке")).toBeVisible();
    await row.getByRole("button", { name: "Подтвердить" }).click();
    await expect(row.getByText("Подтверждена")).toBeVisible();
    await page.goto("/c/flowers");
    await expect(page.getByRole("link", { name: new RegExp(shopName) }).getByText("Реклама")).toBeVisible();
    await logout(page);

    await login(page, owner.email, owner.password);
    await page.goto("/panel/plan");
    await expect(page.getByText(/Оплачен до/)).toBeVisible();
  });

  test("заявка партнёра ждёт одобрения", async ({ page }) => {
    await page.goto("/partners");
    await page.getByLabel("Название магазина").fill(`Заявка ${run}`);
    await page.getByLabel("Адрес магазина").fill("Алматы, ул. Заявочная, 7");
    await page.getByLabel("Ваше имя").fill("Партнёр");
    await page.getByLabel("Телефон").fill("+7 702 111 11 11");
    await page.getByLabel("Почта для входа").fill(`partner-${run}@test.kz`);
    await page.getByLabel("Пароль").fill("Partner12345");
    await page.getByRole("button", { name: "Подать заявку" }).click();
    await page.waitForURL("/panel");
    await expect(page.getByText("Магазин на проверке у администратора")).toBeVisible();
  });
});

test("нельзя выбрать прошедшее время доставки", async ({ page }) => {
  const today = almatyDay(new Date());
  const clock = (day: string, time: string) => page.clock.setFixedTime(new Date(`${day}T${time}:00+05:00`));
  const date = page.getByLabel("Дата", { exact: true });
  const time = page.locator('select[name="deliveryTime"]');
  const options = () => time.locator("option").allTextContents();
  await login(page, "client@flora.kz", "Client12345");
  await page.goto("/s/orange");
  await page.getByRole("button", { name: /Нежность/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Добавить в корзину" }).click();
  await expect(page.getByRole("link", { name: /Корзина, 1/ })).toBeVisible();

  await clock(today, "14:30");
  await page.goto("/checkout");
  await expect(date).toHaveValue(today);
  expect(await options()).toEqual(["15:00–18:00", "18:00–21:00"]);
  await date.fill(addDays(today, 1));
  await expect(time.locator("option")).toHaveCount(4);

  // вечером сегодняшние интервалы закончились — предлагаем завтра
  await clock(today, "18:30");
  await page.reload();
  await expect(date).toHaveValue(addDays(today, 1));
  await expect(date).toHaveAttribute("min", addDays(today, 1));
  await expect(time.locator("option")).toHaveCount(4);

  // страница открыта со вчера: сервер отказывает, форма предлагает свежую дату и не теряет введённое
  await clock(addDays(today, -1), "08:00");
  await page.reload();
  await expect(date).toHaveValue(addDays(today, -1));
  await time.selectOption("12:00–15:00");
  await page.getByLabel("Адрес доставки").fill("Алматы, ул. Тестовая, 5");
  await clock(today, "08:00");
  await page.getByRole("button", { name: "Подтвердить заказ" }).click();
  await expect(page.getByText("Дата доставки уже прошла")).toBeVisible();
  await expect(date).toHaveValue(today);
  await expect(time).toHaveValue("12:00–15:00");
  await expect(page.getByLabel("Адрес доставки")).toHaveValue("Алматы, ул. Тестовая, 5");
});

test("оформление с открытками помещается на экране любой ширины", async ({ page }) => {
  await login(page, "client@flora.kz", "Client12345");
  await page.goto("/s/orange");
  await page.getByRole("button", { name: /Нежность/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Добавить в корзину" }).click();
  await expect(page.getByRole("link", { name: /Корзина, 1/ })).toBeVisible();
  await page.goto("/checkout");
  const row = page.getByTestId("postcards");
  await expect(row).toBeVisible();
  expect(await row.getByRole("button").count()).toBeGreaterThan(3);
  const confirm = page.getByRole("button", { name: "Подтвердить заказ" });
  for (const width of [320, 375, 768, 1024, 1100, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `страница при ширине ${width}`).toBeLessThanOrEqual(0);
    // метки «скоро» не вылезают из рамок способов оплаты
    expect(await page.locator("label:has(input[name=paymentMethod])").evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).length), `способы оплаты при ширине ${width}`).toBe(0);
    const box = (await confirm.boundingBox())!;
    expect(box.x + box.width, `кнопка при ширине ${width}`).toBeLessThanOrEqual(width);
  }
});

test("«Стать партнёром» и раздел «Тариф» помещаются на экране любой ширины", async ({ page }) => {
  await login(page, "orange@flora.kz", "Shop12345");
  await page.waitForURL("/panel");
  for (const path of ["/partners", "/panel/plan"]) {
    await page.goto(path);
    const cards = page.locator("li.panel, fieldset label").filter({ hasText: "в месяц" });
    await expect(cards).toHaveCount(3);
    for (const width of [320, 768, 1024, 1100, 1180, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${path} при ширине ${width}`).toBeLessThanOrEqual(0);
      expect(await cards.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).length), `карточки ${path} при ширине ${width}`).toBe(0);
    }
  }
});
