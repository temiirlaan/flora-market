type Msg = { id: string; body: string; fromStaff: boolean; createdAt: Date };

/** Переписка в обращении: сообщения поддержки слева, покупателя справа. */
export function TicketThread({ messages, you, staff, locale, staffView }: { messages: Msg[]; you: string; staff: string; locale: string; staffView?: boolean }) {
  return (
    <ol className="flex flex-col gap-3">
      {messages.map((m) => {
        const mine = staffView ? m.fromStaff : !m.fromStaff;
        return (
          <li key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${mine ? "self-end bg-blush" : "self-start border border-line bg-paper"}`}>
            <div className="mb-1 flex items-center gap-2 text-xs font-bold text-muted">
              <span>{m.fromStaff ? staff : you}</span>
              <time>{m.createdAt.toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
            </div>
            <p className="whitespace-pre-wrap text-[15px]">{m.body}</p>
          </li>
        );
      })}
    </ol>
  );
}

export const TICKET_TONE: Record<string, string> = { open: "work", answered: "done", closed: "muted" };
