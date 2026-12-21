import { NextResponse, type NextRequest } from "next/server";

// Передаём путь в серверные компоненты (для редиректа на /login?next=...).
export function middleware(req: NextRequest) {
  const h = new Headers(req.headers);
  h.set("x-pathname", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.next({ request: { headers: h } });
}

export const config = { matcher: ["/((?!_next|api/files|favicon).*)"] };
