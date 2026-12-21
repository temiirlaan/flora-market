/**
 * Переводы витрины: русский (основной), казахский, английский.
 * Ключи одинаковые во всех языках — TypeScript не даст забыть перевод.
 * Казахский и английский тексты стоит вычитать носителю языка перед запуском.
 */
import type { CategoryKey } from "@/lib/format";

export const LANGS = ["ru", "kk", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABEL: Record<Lang, string> = { ru: "Рус", kk: "Қаз", en: "Eng" };
export const LANG_COOKIE = "lang";
export const THEME_COOKIE = "theme";
export type Theme = "light" | "dark" | "auto";
export const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark" || v === "auto";

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many;
};

const ru = {
  locale: "ru-RU",
  appTagline: "соберите свой букет",
  menu: {
    open: "Открыть меню", close: "Закрыть меню", main: "Главное меню",
    catalog: "Каталог", forYou: "Для вас",
    favorites: "Избранное", orders: "Мои заказы", support: "Поддержка", payments: "Способы оплаты",
    admin: "Админ-панель", cabinet: "Кабинет магазина",
    seller: "Стать продавцом", sellerHint: "Напишите нам в WhatsApp",
    contacts: "Контакты", about: "О нас", login: "Войти", logout: "Выйти", language: "Язык",
    theme: "Тема", light: "Светлая", dark: "Тёмная", auto: "Как в системе",
  },
  cat: {
    flowers: { title: "Цветочные", short: "Букеты и композиции" },
    cakes: { title: "Кондитерские", short: "Торты, бенто, десерты" },
    bakery: { title: "Выпечка", short: "Пироги, эклеры, наборы" },
    other: { title: "Другие", short: "Подарки и шары" },
  } satisfies Record<CategoryKey, { title: string; short: string }>,
  header: { search: "Поиск магазина", searchPh: "Найти магазин", home: "на главную", cart: "Корзина" },
  footer: {
    about: "Маркетплейс цветочных магазинов и кондитерских Алматы. Букет собираете вы, а делает его магазин.",
    buyers: "Покупателям", flowerShops: "Цветочные магазины", company: "Компания", shops: "Магазинам",
  },
  sellerWa: (app: string) => `Здравствуйте, хочу стать продавцом в приложении «${app}»`,
  supportWa: (app: string) => `Здравствуйте, у меня вопрос по приложению «${app}»`,
  reviews: (n: number) => `${n} ${ruPlural(n, "отзыв", "отзыва", "отзывов")}`,
  noReviews: "Пока без отзывов",
  bouquets: (n: number) => `${n} ${ruPlural(n, "букет", "букета", "букетов")}`,
  fav: { add: (n: string) => `Добавить «${n}» в избранное`, remove: (n: string) => `Убрать «${n}» из избранного`, on: "В избранном", off: "В избранное" },
  home: {
    title: "Букет, который вы собрали сами",
    lead: "Выберите цветочный магазин Алматы, сложите букет из его цветов, обёртки и ленты — и магазин соберёт его точно по вашей картинке.",
    pickShop: "Выбрать магазин", openBuilder: "Открыть конструктор",
    statShops: "Магазинов", statDelivery: "Доставка", statDeliveryVal: "от 2 ч", statPay: "Оплата", statPayVal: "курьеру",
    whatToOrder: "Что заказать", soon: (app: string) => `Скоро на ${app}`,
    flowerShops: "Цветочные магазины", allShops: "Все магазины", how: "Как сделать заказ",
    steps: [
      ["Выберите магазин", "Сравните рейтинг и отзывы — у каждого магазина свои цветы и цены."],
      ["Соберите букет", "Цветы поштучно, обёртка, лента. Цена и картинка меняются сразу."],
      ["Получите доставку", "Магазин подтвердит заказ и соберёт букет по вашей картинке."],
    ] as [string, string][],
    demoLabel: "Пример букета из конструктора", tryWrapper: "Попробуйте другую обёртку",
  },
  category: {
    home: "Главная", search: "Поиск", searchPh: "Название магазина",
    found: (n: number) => `Найдено: ${n}.`, reset: "Сбросить поиск",
    nothing: "Ничего не нашлось", tryOther: "Попробуйте другое название.",
    soonTitle: (t: string) => `${t} скоро появятся`, soonText: "Мы подключаем первые магазины в этом разделе. Пока загляните в цветы.",
    toFlowers: "Перейти к цветам",
  },
  shop: { notPublished: "Магазин ещё не опубликован. Его видите только вы и администратор.", ready: "Готовые букеты", reviews: "Отзывы", noReviews: "Отзывов пока нет", rating: (r: number) => `Оценка ${r} из 5` },
  favorites: { title: "Избранное", lead: "Магазины, которые вы отметили сердечком. Список хранится на этом устройстве.", empty: "Здесь пока пусто", emptyText: "Нажмите ♡ у магазина, чтобы он появился в избранном." },
  contacts: {
    title: "Контакты", lead: "Мы на связи каждый день. Если вопрос по заказу, быстрее всего написать в WhatsApp или через раздел «Поддержка».",
    phone: "Телефон", whatsapp: "WhatsApp", writeWa: "Написать в WhatsApp", email: "Почта", office: "Офис", hours: "Часы работы",
    hoursVal: "Ежедневно с 9:00 до 21:00", address: "Алматы, пр. Абая, 10, офис 5",
    sellerTitle: "У вас цветочный магазин или кондитерская?", sellerText: (app: string) => `Подключим к ${app} и поможем заполнить витрину.`,
  },
  about: {
    title: "О нас",
    p: [
      (app: string) => `${app} — маркетплейс цветочных магазинов и кондитерских. Мы собрали в одном месте местных мастеров, чтобы порадовать близкого человека было просто: выбрать букет или торт, оформить доставку и не переписываться часами в мессенджерах.`,
      () => "Букет можно собрать самому в конструкторе: цветы поштучно, обёртка, лента. Магазин получает заказ с картинкой и точным составом и делает его так, как вы задумали.",
      () => "Мы работаем с небольшими магазинами и помогаем им продавать онлайн: витрина, приём заказов, обработка фото и отзывы — всё в одном кабинете.",
    ],
    facts: [["2026", "год запуска"], ["Алматы", "первый город"], ["24/7", "приём заказов"]] as [string, string][],
  },
  support: {
    title: "Поддержка", lead: (hours: string) => `Ответим в WhatsApp. ${hours}.`,
    write: "Написать в поддержку", writeText1: "Укажите номер заказа из раздела ", writeText2: ", так мы ответим быстрее.",
    faq: "Частые вопросы",
    faqList: [
      ["Где мой заказ?", "Статус каждого заказа виден в разделе «Мои заказы». Он меняется, когда магазин принимает, собирает и передаёт заказ курьеру."],
      ["Как отменить заказ?", "Пока магазин не принял заказ, его можно отменить в «Моих заказах». Если заказ уже принят, напишите нам."],
      ["Букет не похож на картинку", "Напишите нам с номером заказа и фото — разберёмся с магазином."],
    ] as [string, string][],
  },
  pay: {
    title: "Способы оплаты", lead: "Как можно оплатить заказ. Данные карт хранит платёжный сервис, у нас их нет.",
    available: "Доступно", soon: "Скоро",
    cash: ["Наличными курьеру", "Оплата при получении заказа."], apple: ["Apple Pay", "Оплата в одно касание на iPhone и Mac."], google: ["Google Pay", "Для телефонов на Android."],
    card: "Банковская карта", cardText: "Visa, Mastercard, карты Kaspi. Привяжите один раз и платите без ввода данных.",
    bind: "Привязать карту", bindTitle: "Привязка карты", bindNote: "Привязка карт появится после подключения платёжного сервиса. Пока оплатить заказ можно наличными курьеру.",
    number: "Номер карты", exp: "Срок", expPh: "ММ/ГГ", bindBtn: "Привязать", ok: "Понятно", close: "Закрыть",
  },
};

type Dict1 = typeof ru;

const kkPlural = (n: number, w: string) => `${n} ${w}`;

const kk: Dict1 = {
  locale: "kk-KZ",
  appTagline: "өз гүл шоғыңызды жинаңыз",
  menu: {
    open: "Мәзірді ашу", close: "Мәзірді жабу", main: "Басты мәзір",
    catalog: "Каталог", forYou: "Сіз үшін",
    favorites: "Таңдаулылар", orders: "Менің тапсырыстарым", support: "Қолдау қызметі", payments: "Төлем тәсілдері",
    admin: "Әкімші панелі", cabinet: "Дүкен кабинеті",
    seller: "Сатушы болу", sellerHint: "WhatsApp-қа жазыңыз",
    contacts: "Байланыс", about: "Біз туралы", login: "Кіру", logout: "Шығу", language: "Тіл",
    theme: "Тақырып", light: "Ашық", dark: "Қараңғы", auto: "Жүйедегідей",
  },
  cat: {
    flowers: { title: "Гүл дүкендері", short: "Гүл шоқтары мен композициялар" },
    cakes: { title: "Кондитерлер", short: "Торттар, бенто, десерттер" },
    bakery: { title: "Пісірме", short: "Бәліштер, эклерлер, жиынтықтар" },
    other: { title: "Басқалар", short: "Сыйлықтар мен шарлар" },
  },
  header: { search: "Дүкен іздеу", searchPh: "Дүкен табу", home: "басты бетке", cart: "Себет" },
  footer: {
    about: "Алматының гүл дүкендері мен кондитерлерінің маркетплейсі. Гүл шоғын сіз жинайсыз, ал дүкен жасайды.",
    buyers: "Сатып алушыларға", flowerShops: "Гүл дүкендері", company: "Компания", shops: "Дүкендерге",
  },
  sellerWa: (app) => `Сәлеметсіз бе, «${app}» қосымшасында сатушы болғым келеді`,
  supportWa: (app) => `Сәлеметсіз бе, «${app}» қосымшасы бойынша сұрағым бар`,
  reviews: (n) => kkPlural(n, "пікір"),
  noReviews: "Әзірге пікір жоқ",
  bouquets: (n) => kkPlural(n, "гүл шоғы"),
  fav: { add: (n) => `«${n}» таңдаулыларға қосу`, remove: (n) => `«${n}» таңдаулылардан алып тастау`, on: "Таңдаулыларда", off: "Таңдаулыларға" },
  home: {
    title: "Өзіңіз жинаған гүл шоғы",
    lead: "Алматыдағы гүл дүкенін таңдап, оның гүлдерінен, орамасынан және лентасынан гүл шоғын құрастырыңыз — дүкен оны дәл суреттегідей жинайды.",
    pickShop: "Дүкен таңдау", openBuilder: "Конструкторды ашу",
    statShops: "Дүкендер", statDelivery: "Жеткізу", statDeliveryVal: "2 сағаттан", statPay: "Төлем", statPayVal: "курьерге",
    whatToOrder: "Не тапсырыс беруге болады", soon: (app) => `Жақында ${app}-да`,
    flowerShops: "Гүл дүкендері", allShops: "Барлық дүкендер", how: "Қалай тапсырыс беруге болады",
    steps: [
      ["Дүкен таңдаңыз", "Рейтинг пен пікірлерді салыстырыңыз — әр дүкеннің өз гүлдері мен бағалары бар."],
      ["Гүл шоғын жинаңыз", "Гүлдер даналап, орама, лента. Баға мен сурет бірден өзгереді."],
      ["Жеткізуді алыңыз", "Дүкен тапсырысты растап, гүл шоғын сіздің суретіңіз бойынша жинайды."],
    ],
    demoLabel: "Конструктордағы гүл шоғының үлгісі", tryWrapper: "Басқа ораманы көріңіз",
  },
  category: {
    home: "Басты бет", search: "Іздеу", searchPh: "Дүкен атауы",
    found: (n) => `Табылды: ${n}.`, reset: "Іздеуді тазалау",
    nothing: "Ештеңе табылмады", tryOther: "Басқа атауды көріңіз.",
    soonTitle: (t) => `${t} жақында пайда болады`, soonText: "Бұл бөлімге алғашқы дүкендерді қосып жатырмыз. Әзірге гүлдерді қараңыз.",
    toFlowers: "Гүлдерге өту",
  },
  shop: { notPublished: "Дүкен әлі жарияланбаған. Оны тек сіз және әкімші көресіз.", ready: "Дайын гүл шоқтары", reviews: "Пікірлер", noReviews: "Әзірге пікір жоқ", rating: (r) => `Баға: 5-тен ${r}` },
  favorites: { title: "Таңдаулылар", lead: "Жүрекшемен белгілеген дүкендеріңіз. Тізім осы құрылғыда сақталады.", empty: "Мұнда әзірге бос", emptyText: "Дүкен таңдаулыларда пайда болуы үшін ♡ басыңыз." },
  contacts: {
    title: "Байланыс", lead: "Біз күн сайын байланыстамыз. Тапсырыс бойынша сұрақ болса, WhatsApp-қа немесе «Қолдау қызметі» бөліміне жазыңыз.",
    phone: "Телефон", whatsapp: "WhatsApp", writeWa: "WhatsApp-қа жазу", email: "Пошта", office: "Кеңсе", hours: "Жұмыс уақыты",
    hoursVal: "Күн сайын 9:00-ден 21:00-ге дейін", address: "Алматы, Абай даңғылы, 10, 5-кеңсе",
    sellerTitle: "Сізде гүл дүкені немесе кондитерлік бар ма?", sellerText: (app) => `${app}-ға қосып, витринаны толтыруға көмектесеміз.`,
  },
  about: {
    title: "Біз туралы",
    p: [
      (app) => `${app} — гүл дүкендері мен кондитерлердің маркетплейсі. Жақын адамыңызды қуанту оңай болуы үшін жергілікті шеберлерді бір жерге жинадық: гүл шоғын немесе торт таңдап, жеткізуді рәсімдеңіз.`,
      () => "Гүл шоғын конструкторда өзіңіз жинай аласыз: гүлдер даналап, орама, лента. Дүкен тапсырысты сурет пен нақты құрамымен алады және сіз ойлағандай жасайды.",
      () => "Біз шағын дүкендермен жұмыс істеп, оларға онлайн сатуға көмектесеміз: витрина, тапсырыстар, фотоөңдеу және пікірлер — бәрі бір кабинетте.",
    ],
    facts: [["2026", "іске қосылған жыл"], ["Алматы", "алғашқы қала"], ["24/7", "тапсырыс қабылдау"]],
  },
  support: {
    title: "Қолдау қызметі", lead: (hours) => `WhatsApp арқылы жауап береміз. ${hours}.`,
    write: "Қолдау қызметіне жазу", writeText1: "Тапсырыс нөмірін мына бөлімнен көрсетіңіз: ", writeText2: ", сонда жылдам жауап береміз.",
    faq: "Жиі қойылатын сұрақтар",
    faqList: [
      ["Тапсырысым қайда?", "Әр тапсырыстың күйі «Менің тапсырыстарым» бөлімінде көрінеді. Дүкен қабылдағанда, жинағанда және курьерге бергенде өзгереді."],
      ["Тапсырысты қалай болдырмауға болады?", "Дүкен қабылдағанға дейін тапсырысты «Менің тапсырыстарымда» болдырмауға болады. Қабылданып қойса, бізге жазыңыз."],
      ["Гүл шоғы суретке ұқсамайды", "Тапсырыс нөмірі мен фотосын жіберіңіз — дүкенмен бірге шешеміз."],
    ],
  },
  pay: {
    title: "Төлем тәсілдері", lead: "Тапсырысты қалай төлеуге болады. Карта деректерін төлем қызметі сақтайды, бізде олар жоқ.",
    available: "Қолжетімді", soon: "Жақында",
    cash: ["Курьерге қолма-қол", "Тапсырысты алғанда төлеу."], apple: ["Apple Pay", "iPhone мен Mac-та бір түрту арқылы төлеу."], google: ["Google Pay", "Android телефондары үшін."],
    card: "Банк картасы", cardText: "Visa, Mastercard, Kaspi карталары. Бір рет байлап, деректерді енгізбей төлеңіз.",
    bind: "Картаны байлау", bindTitle: "Картаны байлау", bindNote: "Карталарды байлау төлем қызметі қосылғаннан кейін пайда болады. Әзірге курьерге қолма-қол төлеуге болады.",
    number: "Карта нөмірі", exp: "Мерзімі", expPh: "АА/ЖЖ", bindBtn: "Байлау", ok: "Түсінікті", close: "Жабу",
  },
};

const en: Dict1 = {
  locale: "en-GB",
  appTagline: "build your own bouquet",
  menu: {
    open: "Open menu", close: "Close menu", main: "Main menu",
    catalog: "Catalog", forYou: "For you",
    favorites: "Favorites", orders: "My orders", support: "Support", payments: "Payment methods",
    admin: "Admin panel", cabinet: "Shop dashboard",
    seller: "Become a seller", sellerHint: "Message us on WhatsApp",
    contacts: "Contacts", about: "About us", login: "Sign in", logout: "Sign out", language: "Language",
    theme: "Theme", light: "Light", dark: "Dark", auto: "System",
  },
  cat: {
    flowers: { title: "Flower shops", short: "Bouquets and arrangements" },
    cakes: { title: "Confectioneries", short: "Cakes, bento, desserts" },
    bakery: { title: "Bakery", short: "Pies, eclairs, sets" },
    other: { title: "Other", short: "Gifts and balloons" },
  },
  header: { search: "Search shops", searchPh: "Find a shop", home: "home", cart: "Cart" },
  footer: {
    about: "A marketplace of Almaty flower shops and confectioneries. You design the bouquet, the shop makes it.",
    buyers: "For customers", flowerShops: "Flower shops", company: "Company", shops: "For shops",
  },
  sellerWa: (app) => `Hello, I would like to become a seller on ${app}`,
  supportWa: (app) => `Hello, I have a question about ${app}`,
  reviews: (n) => `${n} ${n === 1 ? "review" : "reviews"}`,
  noReviews: "No reviews yet",
  bouquets: (n) => `${n} ${n === 1 ? "bouquet" : "bouquets"}`,
  fav: { add: (n) => `Add “${n}” to favorites`, remove: (n) => `Remove “${n}” from favorites`, on: "In favorites", off: "Add to favorites" },
  home: {
    title: "A bouquet you designed yourself",
    lead: "Pick an Almaty flower shop, build a bouquet from its flowers, wrapping and ribbon, and the shop will make it exactly like your picture.",
    pickShop: "Choose a shop", openBuilder: "Open the builder",
    statShops: "Shops", statDelivery: "Delivery", statDeliveryVal: "from 2 h", statPay: "Payment", statPayVal: "on delivery",
    whatToOrder: "What to order", soon: (app) => `Coming soon to ${app}`,
    flowerShops: "Flower shops", allShops: "All shops", how: "How to order",
    steps: [
      ["Choose a shop", "Compare ratings and reviews: every shop has its own flowers and prices."],
      ["Build a bouquet", "Flowers by the stem, wrapping, ribbon. Price and picture update instantly."],
      ["Get it delivered", "The shop confirms the order and makes the bouquet from your picture."],
    ],
    demoLabel: "Sample bouquet from the builder", tryWrapper: "Try another wrapping",
  },
  category: {
    home: "Home", search: "Search", searchPh: "Shop name",
    found: (n) => `Found: ${n}.`, reset: "Clear search",
    nothing: "Nothing found", tryOther: "Try another name.",
    soonTitle: (t) => `${t} are coming soon`, soonText: "We are onboarding the first shops in this section. Meanwhile, have a look at flowers.",
    toFlowers: "Go to flowers",
  },
  shop: { notPublished: "This shop is not published yet. Only you and the administrator can see it.", ready: "Ready-made bouquets", reviews: "Reviews", noReviews: "No reviews yet", rating: (r) => `Rated ${r} out of 5` },
  favorites: { title: "Favorites", lead: "Shops you marked with a heart. The list is stored on this device.", empty: "Nothing here yet", emptyText: "Tap ♡ on a shop to add it to favorites." },
  contacts: {
    title: "Contacts", lead: "We are available every day. For questions about an order, message us on WhatsApp or use the Support section.",
    phone: "Phone", whatsapp: "WhatsApp", writeWa: "Message on WhatsApp", email: "Email", office: "Office", hours: "Opening hours",
    hoursVal: "Daily, 9:00 to 21:00", address: "Almaty, Abay Ave 10, office 5",
    sellerTitle: "Do you run a flower shop or a confectionery?", sellerText: (app) => `We will connect you to ${app} and help fill your storefront.`,
  },
  about: {
    title: "About us",
    p: [
      (app) => `${app} is a marketplace of flower shops and confectioneries. We brought local makers together so that delighting someone close is simple: pick a bouquet or a cake, arrange delivery, and skip hours of messaging.`,
      () => "You can design a bouquet yourself in the builder: flowers by the stem, wrapping, ribbon. The shop receives the order with a picture and the exact composition and makes it the way you imagined.",
      () => "We work with small shops and help them sell online: storefront, orders, photo processing and reviews, all in one dashboard.",
    ],
    facts: [["2026", "launched"], ["Almaty", "first city"], ["24/7", "orders accepted"]],
  },
  support: {
    title: "Support", lead: (hours) => `We reply on WhatsApp. ${hours}.`,
    write: "Contact support", writeText1: "Include your order number from ", writeText2: " so we can reply faster.",
    faq: "FAQ",
    faqList: [
      ["Where is my order?", "Each order's status is shown in My orders. It changes when the shop accepts, prepares and hands the order to the courier."],
      ["How do I cancel an order?", "You can cancel in My orders until the shop accepts it. If it has already been accepted, message us."],
      ["The bouquet doesn't look like the picture", "Send us the order number and a photo, and we will sort it out with the shop."],
    ],
  },
  pay: {
    title: "Payment methods", lead: "How you can pay for an order. Card details are stored by the payment provider, not by us.",
    available: "Available", soon: "Soon",
    cash: ["Cash to the courier", "Pay when you receive the order."], apple: ["Apple Pay", "One-tap payment on iPhone and Mac."], google: ["Google Pay", "For Android phones."],
    card: "Bank card", cardText: "Visa, Mastercard, Kaspi cards. Link once and pay without typing details.",
    bind: "Link a card", bindTitle: "Link a card", bindNote: "Card linking will be available once a payment provider is connected. For now you can pay the courier in cash.",
    number: "Card number", exp: "Expiry", expPh: "MM/YY", bindBtn: "Link", ok: "Got it", close: "Close",
  },
};

/* ---------- Корзина, заказ, вход, конструктор ---------- */

const ru2 = {
  tickets: {
    newTitle: "Новое обращение", order: "Какой заказ", noOrder: "Вопрос не про заказ", topic: "Тема",
    topics: { order: "Проблема с заказом", delivery: "Доставка", payment: "Оплата", other: "Другое" } as Record<string, string>,
    message: "Сообщение", messagePh: "Опишите, что случилось. Можно приложить номер заказа или детали доставки.",
    send: "Отправить", sending: "Отправляем…", mine: "Мои обращения", none: "Обращений пока нет",
    ticket: (n: number) => `Обращение №${n}`,
    statuses: { open: "Ждёт ответа", answered: "Есть ответ", closed: "Закрыто" } as Record<string, string>,
    loginToWrite: "Войдите, чтобы написать в поддержку и выбрать заказ, с которым нужна помощь.",
    you: "Вы", staff: "Поддержка", reply: "Ответить", replyPh: "Ваш ответ", closeTicket: "Закрыть обращение",
    closedNote: "Обращение закрыто. Если вопрос остался, создайте новое.", orWa: "Срочно? Напишите в WhatsApp",
    all: "Все обращения", help: "Помощь с заказом", created: "Обращение отправлено. Ответ появится здесь.",
    errEmpty: "Напишите сообщение (от 5 символов)", errOrder: "Этот заказ не найден среди ваших", errClosed: "Обращение уже закрыто",
    orderLabel: (n: number, shop: string, date: string) => `№${n} · ${shop} · ${date}`,
  },
  status: { new: "Новый", accepted: "Принят", in_progress: "Собирается", delivering: "Доставляется", completed: "Выполнен", rejected: "Отклонён магазином", cancelled: "Отменён" } as Record<string, string>,
  payMethod: { cash: ["Наличными курьеру", "наличными при получении"], card: ["Банковской картой", "картой"], apple_pay: ["Apple Pay", "Apple Pay"], google_pay: ["Google Pay", "Google Pay"] } as Record<string, [string, string]>,
  shopView: {
    empty: "У магазина пока нет готовых букетов — соберите свой в конструкторе.", create: "Создать свой букет",
    close: "Закрыть", composition: "Состав", added: "Добавлено в корзину", add: "Добавить в корзину", edit: "Изменить в конструкторе",
  },
  cart: {
    title: "Корзина", empty: "В корзине пусто", emptyText: "Выберите магазин и соберите букет — он появится здесь.",
    added: "Букет добавлен в корзину.", addMore: "Добавить ещё букет",
    less: "Меньше", qty: "Количество", more: "Больше", remove: "Удалить",
    bouquets: "Букетов", delivery: "Доставка", deliveryVal: "по тарифу магазина", total: "Итого",
    split: (n: number) => `Заказ уйдёт в ${n} ${ruPlural(n, "магазин", "магазина", "магазинов")}, каждый доставит свою часть.`,
    checkout: "Перейти к оформлению",
  },
  checkout: {
    title: "Оформление заказа", empty: "Корзина пуста",
    recipient: "Получатель", name: "Имя получателя", phone: "Телефон получателя", address: "Адрес доставки", addressPh: "Улица, дом, квартира, подъезд",
    date: "Дата", time: "Время", comment: "Комментарий для магазина", commentPh: "Например: позвонить получателю за час",
    payment: "Способ оплаты", soon: "скоро", yourOrder: "Ваш заказ", total: "Итого", sending: "Отправляем…", confirm: "Подтвердить заказ",
    postcard: "Открытка", postcardNone: "Без открытки", postcardFree: "бесплатно", postcardText: "Текст открытки", postcardTextPh: "Например: С днём рождения! Люблю тебя",
  },
  account: {
    title: "Мои заказы",
    placed: (n: number) => n > 1 ? `Заказ отправлен в ${n} ${ruPlural(n, "магазин", "магазина", "магазинов")}.` : "Заказ отправлен в магазин.",
    placedHint: "Статус обновится, когда магазин его примет.",
    empty: "Заказов пока нет", emptyText: "Соберите первый букет — он появится здесь со статусом доставки.",
    current: "Текущие", history: "История заказов", order: (n: number) => `Заказ №${n}`,
    delivery: "Доставка", shopNote: "Магазин:", payment: "оплата", yourRating: "Ваша оценка:",
    cancel: "Отменить заказ", cancelQ: "Отменить заказ?", yes: "Да, отменить", no: "Нет",
    thanks: "Спасибо за отзыв!", rate: "Оцените заказ", rating: "Оценка", of5: (n: number) => `${n} из 5`, reviewPh: "Что понравилось, что улучшить", sendReview: "Отправить отзыв",
  },
  auth: {
    login: "Вход", loginLead: "Для покупателей, магазинов и администраторов.", email: "Почта", password: "Пароль",
    signingIn: "Входим…", signIn: "Войти", noAccount: "Нет аккаунта? ", signUp: "Зарегистрироваться",
    register: "Регистрация", registerLead: "Нужна, чтобы оформить заказ и следить за доставкой.",
    name: "Имя", phone: "Телефон", creating: "Создаём…", create: "Создать аккаунт", haveAccount: "Уже есть аккаунт? ",
    shopName: "Название магазина", shopAddress: "Адрес магазина", shopAddressPh: "Алматы, улица, дом", yourName: "Ваше имя", loginEmail: "Почта для входа",
    sending: "Отправляем…", apply: "Подать заявку",
  },
  partners: {
    title: "Стать партнёром", h1: (app: string) => `Продавайте букеты через ${app}`,
    lead: "Покупатели сами собирают букет из ваших цветов по вашим ценам. Вы получаете заказ с картинкой и точным составом — без переписки в мессенджерах.",
    points: ["Загружаете цветы, обёртки и ленты со своими ценами", "Фото обрабатываются автоматически: фон убирается, цвет выравнивается", "Заказы приходят в кабинет: принять, собрать, отправить"],
    note: "После заявки магазин проверит администратор. До одобрения вы можете заполнить каталог.", form: "Заявка магазина",
  },
  builder: {
    title: "Конструктор букета", crumb: "Конструктор", edit: (n: string) => `Изменить «${n}»`, own: "Соберите свой букет",
    max: (n: number) => `В одном букете — до ${n} цветов`, addOne: "Добавьте хотя бы один цветок",
    changed: (n: string) => `${n}, изменённый`, ownName: "Свой букет",
    hint: "Картинка показывает состав и цвета. Магазин соберёт букет из настоящих цветов по этому макету.",
    flowers: "Цветы", stems: (n: number) => `${n} ${ruPlural(n, "цветок", "цветка", "цветов")}`, each: "за шт.",
    qtyOf: (n: string) => `Количество: ${n}`, minus: "Убрать один", plus: "Добавить один", noFlowers: "Магазин ещё не добавил цветы.",
    wrapper: "Обёртка", noWrapper: "Без обёртки", doubleLayer: "Двойной слой", ribbon: "Лента", noRibbon: "Без ленты",
    addFlowers: "Добавьте цветы", ready: (n: string) => `Готовый букет «${n}»`,
    canvasEmpty: "Добавьте цветы — букет появится здесь", canvasMore: (s: number, n: number) => `На картинке ${s} из ${n} цветов`, back: "Назад к магазину", toCart: "В корзину",
  },
};

const kk2: typeof ru2 = {
  tickets: {
    newTitle: "Жаңа өтініш", order: "Қай тапсырыс", noOrder: "Тапсырысқа қатысы жоқ сұрақ", topic: "Тақырып",
    topics: { order: "Тапсырыс бойынша мәселе", delivery: "Жеткізу", payment: "Төлем", other: "Басқа" },
    message: "Хабарлама", messagePh: "Не болғанын сипаттаңыз. Тапсырыс нөмірін немесе жеткізу мәліметтерін қосуға болады.",
    send: "Жіберу", sending: "Жіберілуде…", mine: "Менің өтініштерім", none: "Әзірге өтініш жоқ",
    ticket: (n) => `№${n} өтініш`,
    statuses: { open: "Жауап күтуде", answered: "Жауап бар", closed: "Жабылды" },
    loginToWrite: "Қолдау қызметіне жазу және көмек керек тапсырысты таңдау үшін кіріңіз.",
    you: "Сіз", staff: "Қолдау қызметі", reply: "Жауап беру", replyPh: "Сіздің жауабыңыз", closeTicket: "Өтінішті жабу",
    closedNote: "Өтініш жабылды. Сұрақ қалса, жаңасын жасаңыз.", orWa: "Шұғыл ма? WhatsApp-қа жазыңыз",
    all: "Барлық өтініштер", help: "Тапсырыс бойынша көмек", created: "Өтініш жіберілді. Жауап осында пайда болады.",
    errEmpty: "Хабарлама жазыңыз (кемінде 5 таңба)", errOrder: "Бұл тапсырыс сіздің тапсырыстарыңыздың арасында жоқ", errClosed: "Өтініш жабылып қойған",
    orderLabel: (n, shop, date) => `№${n} · ${shop} · ${date}`,
  },
  status: { new: "Жаңа", accepted: "Қабылданды", in_progress: "Жиналуда", delivering: "Жеткізілуде", completed: "Орындалды", rejected: "Дүкен бас тартты", cancelled: "Болдырылмады" },
  payMethod: { cash: ["Курьерге қолма-қол", "алғанда қолма-қол"], card: ["Банк картасымен", "картамен"], apple_pay: ["Apple Pay", "Apple Pay"], google_pay: ["Google Pay", "Google Pay"] },
  shopView: {
    empty: "Дүкенде әзірге дайын гүл шоқтары жоқ — конструкторда өзіңіз жинаңыз.", create: "Өз гүл шоғыңызды жасау",
    close: "Жабу", composition: "Құрамы", added: "Себетке қосылды", add: "Себетке қосу", edit: "Конструкторда өзгерту",
  },
  cart: {
    title: "Себет", empty: "Себет бос", emptyText: "Дүкен таңдап, гүл шоғын жинаңыз — ол осында пайда болады.",
    added: "Гүл шоғы себетке қосылды.", addMore: "Тағы гүл шоғын қосу",
    less: "Азайту", qty: "Саны", more: "Көбейту", remove: "Жою",
    bouquets: "Гүл шоқтары", delivery: "Жеткізу", deliveryVal: "дүкен тарифі бойынша", total: "Барлығы",
    split: (n) => `Тапсырыс ${n} дүкенге жіберіледі, әрқайсысы өз бөлігін жеткізеді.`,
    checkout: "Рәсімдеуге өту",
  },
  checkout: {
    title: "Тапсырысты рәсімдеу", empty: "Себет бос",
    recipient: "Алушы", name: "Алушының аты", phone: "Алушының телефоны", address: "Жеткізу мекенжайы", addressPh: "Көше, үй, пәтер, кіреберіс",
    date: "Күні", time: "Уақыты", comment: "Дүкенге пікір", commentPh: "Мысалы: алушыға бір сағат бұрын қоңырау шалу",
    payment: "Төлем тәсілі", soon: "жақында", yourOrder: "Сіздің тапсырысыңыз", total: "Барлығы", sending: "Жіберілуде…", confirm: "Тапсырысты растау",
    postcard: "Ашықхат", postcardNone: "Ашықхатсыз", postcardFree: "тегін", postcardText: "Ашықхат мәтіні", postcardTextPh: "Мысалы: Туған күніңмен! Сені жақсы көремін",
  },
  account: {
    title: "Менің тапсырыстарым",
    placed: (n) => n > 1 ? `Тапсырыс ${n} дүкенге жіберілді.` : "Тапсырыс дүкенге жіберілді.",
    placedHint: "Дүкен қабылдағанда күйі жаңарады.",
    empty: "Әзірге тапсырыс жоқ", emptyText: "Алғашқы гүл шоғын жинаңыз — ол осында жеткізу күйімен пайда болады.",
    current: "Ағымдағы", history: "Тапсырыстар тарихы", order: (n) => `№${n} тапсырыс`,
    delivery: "Жеткізу", shopNote: "Дүкен:", payment: "төлем", yourRating: "Сіздің бағаңыз:",
    cancel: "Тапсырысты болдырмау", cancelQ: "Тапсырысты болдырмау керек пе?", yes: "Иә, болдырмау", no: "Жоқ",
    thanks: "Пікіріңізге рақмет!", rate: "Тапсырысты бағалаңыз", rating: "Баға", of5: (n) => `5-тен ${n}`, reviewPh: "Не ұнады, нені жақсартуға болады", sendReview: "Пікір жіберу",
  },
  auth: {
    login: "Кіру", loginLead: "Сатып алушылар, дүкендер және әкімшілер үшін.", email: "Пошта", password: "Құпиясөз",
    signingIn: "Кіруде…", signIn: "Кіру", noAccount: "Аккаунт жоқ па? ", signUp: "Тіркелу",
    register: "Тіркелу", registerLead: "Тапсырыс беру және жеткізуді бақылау үшін қажет.",
    name: "Аты", phone: "Телефон", creating: "Жасалуда…", create: "Аккаунт жасау", haveAccount: "Аккаунтыңыз бар ма? ",
    shopName: "Дүкен атауы", shopAddress: "Дүкен мекенжайы", shopAddressPh: "Алматы, көше, үй", yourName: "Сіздің атыңыз", loginEmail: "Кіруге арналған пошта",
    sending: "Жіберілуде…", apply: "Өтінім беру",
  },
  partners: {
    title: "Серіктес болу", h1: (app) => `${app} арқылы гүл шоқтарын сатыңыз`,
    lead: "Сатып алушылар гүл шоғын сіздің гүлдеріңізден сіздің бағаңыз бойынша өздері жинайды. Сіз тапсырысты сурет пен нақты құрамымен аласыз — мессенджерде хат алмасусыз.",
    points: ["Гүлдерді, ораманы және лентаны өз бағаңызбен жүктейсіз", "Фотолар автоматты түрде өңделеді: фон алынады, түсі түзетіледі", "Тапсырыстар кабинетке келеді: қабылдау, жинау, жіберу"],
    note: "Өтінімнен кейін дүкенді әкімші тексереді. Мақұлданғанға дейін каталогты толтыруға болады.", form: "Дүкен өтінімі",
  },
  builder: {
    title: "Гүл шоғы конструкторы", crumb: "Конструктор", edit: (n) => `«${n}» өзгерту`, own: "Өз гүл шоғыңызды жинаңыз",
    max: (n) => `Бір гүл шоғында ${n} гүлге дейін`, addOne: "Кемінде бір гүл қосыңыз",
    changed: (n) => `${n}, өзгертілген`, ownName: "Өз гүл шоғым",
    hint: "Сурет құрамы мен түстерін көрсетеді. Дүкен гүл шоғын осы макет бойынша нағыз гүлдерден жинайды.",
    flowers: "Гүлдер", stems: (n) => `${n} гүл`, each: "дана үшін",
    qtyOf: (n) => `Саны: ${n}`, minus: "Біреуін алу", plus: "Біреуін қосу", noFlowers: "Дүкен әлі гүл қоспаған.",
    wrapper: "Орама", noWrapper: "Орамасыз", doubleLayer: "Қос қабат", ribbon: "Лента", noRibbon: "Лентасыз",
    addFlowers: "Гүл қосыңыз", ready: (n) => `«${n}» дайын гүл шоғы`,
    canvasEmpty: "Гүл қосыңыз — гүл шоғы осында пайда болады", canvasMore: (s, n) => `Суретте ${n} гүлдің ${s}-і`, back: "Дүкенге оралу", toCart: "Себетке",
  },
};

const en2: typeof ru2 = {
  tickets: {
    newTitle: "New request", order: "Which order", noOrder: "Not about an order", topic: "Topic",
    topics: { order: "Problem with an order", delivery: "Delivery", payment: "Payment", other: "Other" },
    message: "Message", messagePh: "Describe what happened. You can add delivery details.",
    send: "Send", sending: "Sending…", mine: "My requests", none: "No requests yet",
    ticket: (n) => `Request #${n}`,
    statuses: { open: "Awaiting reply", answered: "Answered", closed: "Closed" },
    loginToWrite: "Sign in to contact support and choose the order you need help with.",
    you: "You", staff: "Support", reply: "Reply", replyPh: "Your reply", closeTicket: "Close request",
    closedNote: "This request is closed. If you still have a question, create a new one.", orWa: "Urgent? Message us on WhatsApp",
    all: "All requests", help: "Help with order", created: "Request sent. The reply will appear here.",
    errEmpty: "Write a message (at least 5 characters)", errOrder: "This order is not among yours", errClosed: "This request is already closed",
    orderLabel: (n, shop, date) => `#${n} · ${shop} · ${date}`,
  },
  status: { new: "New", accepted: "Accepted", in_progress: "Being made", delivering: "Out for delivery", completed: "Delivered", rejected: "Declined by shop", cancelled: "Cancelled" },
  payMethod: { cash: ["Cash to the courier", "cash on delivery"], card: ["Bank card", "by card"], apple_pay: ["Apple Pay", "Apple Pay"], google_pay: ["Google Pay", "Google Pay"] },
  shopView: {
    empty: "This shop has no ready-made bouquets yet. Build your own in the builder.", create: "Build your own bouquet",
    close: "Close", composition: "Composition", added: "Added to cart", add: "Add to cart", edit: "Edit in builder",
  },
  cart: {
    title: "Cart", empty: "Your cart is empty", emptyText: "Choose a shop and build a bouquet, it will appear here.",
    added: "Bouquet added to cart.", addMore: "Add another bouquet",
    less: "Less", qty: "Quantity", more: "More", remove: "Remove",
    bouquets: "Bouquets", delivery: "Delivery", deliveryVal: "per shop rates", total: "Total",
    split: (n) => `The order will go to ${n} shops, each delivers its part.`,
    checkout: "Proceed to checkout",
  },
  checkout: {
    title: "Checkout", empty: "Your cart is empty",
    recipient: "Recipient", name: "Recipient name", phone: "Recipient phone", address: "Delivery address", addressPh: "Street, building, flat, entrance",
    date: "Date", time: "Time", comment: "Note for the shop", commentPh: "For example: call the recipient an hour before",
    payment: "Payment method", soon: "soon", yourOrder: "Your order", total: "Total", sending: "Sending…", confirm: "Place order",
    postcard: "Greeting card", postcardNone: "No card", postcardFree: "free", postcardText: "Card message", postcardTextPh: "For example: Happy birthday! Love you",
  },
  account: {
    title: "My orders",
    placed: (n) => n > 1 ? `Your order was sent to ${n} shops.` : "Your order was sent to the shop.",
    placedHint: "The status will update once the shop accepts it.",
    empty: "No orders yet", emptyText: "Build your first bouquet and it will appear here with its delivery status.",
    current: "Current", history: "Order history", order: (n) => `Order #${n}`,
    delivery: "Delivery", shopNote: "Shop:", payment: "payment", yourRating: "Your rating:",
    cancel: "Cancel order", cancelQ: "Cancel this order?", yes: "Yes, cancel", no: "No",
    thanks: "Thanks for your review!", rate: "Rate your order", rating: "Rating", of5: (n) => `${n} out of 5`, reviewPh: "What you liked, what to improve", sendReview: "Send review",
  },
  auth: {
    login: "Sign in", loginLead: "For customers, shops and administrators.", email: "Email", password: "Password",
    signingIn: "Signing in…", signIn: "Sign in", noAccount: "No account? ", signUp: "Sign up",
    register: "Sign up", registerLead: "You need an account to place orders and track delivery.",
    name: "Name", phone: "Phone", creating: "Creating…", create: "Create account", haveAccount: "Already have an account? ",
    shopName: "Shop name", shopAddress: "Shop address", shopAddressPh: "Almaty, street, building", yourName: "Your name", loginEmail: "Login email",
    sending: "Sending…", apply: "Apply",
  },
  partners: {
    title: "Become a partner", h1: (app) => `Sell bouquets on ${app}`,
    lead: "Customers build bouquets from your flowers at your prices. You get the order with a picture and the exact composition, with no back-and-forth in messengers.",
    points: ["Upload flowers, wrapping and ribbons with your prices", "Photos are processed automatically: background removed, colour corrected", "Orders arrive in your dashboard: accept, prepare, send"],
    note: "After you apply, an administrator reviews the shop. You can fill in your catalog before approval.", form: "Shop application",
  },
  builder: {
    title: "Bouquet builder", crumb: "Builder", edit: (n) => `Edit “${n}”`, own: "Build your own bouquet",
    max: (n) => `Up to ${n} flowers per bouquet`, addOne: "Add at least one flower",
    changed: (n) => `${n}, customised`, ownName: "My bouquet",
    hint: "The picture shows composition and colours. The shop will make the bouquet from real flowers following this layout.",
    flowers: "Flowers", stems: (n) => `${n} ${n === 1 ? "stem" : "stems"}`, each: "each",
    qtyOf: (n) => `Quantity: ${n}`, minus: "Remove one", plus: "Add one", noFlowers: "The shop hasn't added flowers yet.",
    wrapper: "Wrapping", noWrapper: "No wrapping", doubleLayer: "Double layer", ribbon: "Ribbon", noRibbon: "No ribbon",
    addFlowers: "Add flowers", ready: (n) => `Ready-made bouquet “${n}”`,
    canvasEmpty: "Add flowers and the bouquet will appear here", canvasMore: (s, n) => `Showing ${s} of ${n} flowers`, back: "Back to shop", toCart: "Add to cart",
  },
};

export type Dict = Dict1 & typeof ru2;
export const DICTS: Record<Lang, Dict> = { ru: { ...ru, ...ru2 }, kk: { ...kk, ...kk2 }, en: { ...en, ...en2 } };
export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);
