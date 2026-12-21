/** Иконки админ-панели: один стиль линий для всех. */
const I = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
export const AdminIcon = {
  orders: <I d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4" />,
  today: <I d="M4 6h16v14H4zM4 10h16M8 3v4m8-4v4" />,
  money: <I d="M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />,
  check: <I d="M5 12.5 10 17 19 7" />,
  shop: <I d="M4 10 5.5 4h13L20 10M4 10v10h16V10M4 10h16M9 20v-5h6v5" />,
  photo: <I d="M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15.5 8.5h.01" />,
  card: <I d="M3 6h18v12H3zM3 10h18M7 15h4" />,
  clock: <I d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2" />,
  support: <I d="M5 12a7 7 0 1 1 3 5.7L4 19l1.3-3.6A7 7 0 0 1 5 12Zm4.5-1.5h.01m2.5 0h.01m2.5 0h.01" />,
  users: <I d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 10a6 6 0 0 1 12 0m2-10a3 3 0 1 0 0-6m4 16a5 5 0 0 0-4-5" />,
};
