import { describe, expect, it } from "vitest";
import { connectCode, findConnect, linkButton, orderMessage, parseConnectCode } from "../../src/lib/telegram";

const token = "123456:TEST-token";
const shopId = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";

describe("подключение Telegram", () => {
  it("код подключения укладывается в лимит Telegram и раскодируется обратно", () => {
    const code = connectCode(shopId, token);
    expect(code.length).toBeLessThanOrEqual(64);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(parseConnectCode(code, token)).toBe(shopId);
  });

  it("поддельный код или чужой токен не принимаются", () => {
    const code = connectCode(shopId, token);
    const other = "aaaaaaaa-9a4d-4e6f-8b2a-1c3d5e7f9a0b";
    expect(parseConnectCode(other.replace(/-/g, "") + code.slice(32), token)).toBeNull();
    expect(parseConnectCode(code, "999:other")).toBeNull();
    expect(parseConnectCode("мусор", token)).toBeNull();
  });

  it("находит чат магазина среди сообщений боту", () => {
    const updates = [
      { update_id: 1, message: { text: "/start", chat: { id: 1 } } },
      { update_id: 2, message: { text: `/start ${connectCode(shopId, token)}`, chat: { id: 42 } } },
      { update_id: 3, message: { text: "привет", chat: { id: 7 } } },
    ];
    expect(findConnect(updates, shopId, token)).toBe("42");
    expect(findConnect(updates, "aaaaaaaa-9a4d-4e6f-8b2a-1c3d5e7f9a0b", token)).toBeNull();
  });
});

describe("сообщение о заказе", () => {
  it("содержит номер, сумму, состав, открытку и экранирует HTML", () => {
    const text = orderMessage({
      number: 12, total: 13000, deliveryDate: "2026-12-25", deliveryTime: "15:00–18:00",
      address: "Абая 1 <кв 2>", recipientName: "Айгерим", phone: "+7 701 000 00 00", comment: "",
      items: [{ title: "Нежность", qty: 2 }], postcardName: "Мини", postcardText: "С днём рождения!",
    });
    expect(text).toContain("Новый заказ №12");
    expect(text).toMatch(/13\s000 ₸/);
    expect(text).toContain("Нежность × 2");
    expect(text).toContain("Открытка: Мини — «С днём рождения!»");
    expect(text).toContain("25 декабря");
    expect(text).toContain("Абая 1 &lt;кв 2&gt;");
  });

  it("кнопка «Открыть в кабинете» только для публичного адреса", () => {
    expect(linkButton("Открыть", "https://flora.kz/panel")).toEqual({ text: "Открыть", url: "https://flora.kz/panel" });
    expect(linkButton("Открыть", "http://localhost:3000/panel")).toBeUndefined();
    expect(linkButton("Открыть", "http://192.168.0.5:3000/panel")).toBeUndefined();
    expect(linkButton("Открыть", undefined)).toBeUndefined();
  });
});
