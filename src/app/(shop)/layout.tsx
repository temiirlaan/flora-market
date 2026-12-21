import { Footer, Header } from "@/components/Header";
import { SideMenu } from "@/components/SideMenu";
import { getUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n/server";
import { LangProvider } from "@/lib/i18n/client";
import { DICTS } from "@/lib/i18n/dict";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getUser(), getLang()]);
  return (
    <LangProvider lang={lang}>
      <Header />
      <div className="lg:flex">
        {/* На компьютере меню всегда слева, на телефоне — по кнопке ☰ в шапке */}
        <aside className="hidden border-r border-line bg-paper lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-64px)] lg:w-64 lg:flex-none lg:overflow-y-auto lg:px-3 lg:py-4">
          <SideMenu user={user} t={DICTS[lang]} />
        </aside>
        <div className="min-w-0 flex-1">
          <main>{children}</main>
          <Footer />
        </div>
      </div>
    </LangProvider>
  );
}
