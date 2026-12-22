export type PhotoView = { url: string; w: number; h: number } | null;

export type ItemKind =
  | "flower" | "wrapper" | "ribbon"
  | "cake_tier" | "cake_filling" | "cake_coating" | "cake_decor" | "cake_box"
  | "toy" | "balloon";

/** Особенности товара. Какие поля и значения есть у каждого вида — в item-options.ts. */
export type ItemOptions = {
  shape?: string;
  finish?: string;
  /** Диаметр яруса торта, см. */
  size?: number;
  /** Надпись на шаре. */
  text?: string;
};

export type CatalogItem = {
  id: string;
  kind: ItemKind;
  name: string;
  price: number;
  color: string;
  options: ItemOptions;
  isStandard: boolean;
  photo: PhotoView;
};

export type Composition = {
  flowers: Record<string, number>;
  wrapperId: string | null;
  ribbonId: string | null;
  doubleLayer: boolean;
  /** Торт. У букетов, собранных до появления тортов, поля нет. */
  cake?: Cake | null;
  /** Аксессуары: игрушки и шары, id → количество. */
  extras?: Record<string, number>;
};

export type CakeTier = { tierId: string; fillingId: string | null; coatingId: string | null };
export type Cake = {
  /** Снизу вверх, от большего яруса к меньшему. */
  tiers: CakeTier[];
  decorIds: string[];
  boxId: string | null;
  inscription: string;
};

export type ReadyBouquet = {
  id: string;
  name: string;
  description: string;
  price: number;
  composition: Composition;
  photo: PhotoView;
};

export type CartLine = {
  key: string;
  shopId: string;
  shopSlug: string;
  shopName: string;
  title: string;
  bouquetId: string | null;
  composition: Composition;
  lines: string[];
  price: number;
  qty: number;
  /** Открытка, выбранная в конструкторе: подставится при оформлении. */
  postcardId?: string | null;
  preview: string | null; // url фото готового букета или dataURL рендера
};
