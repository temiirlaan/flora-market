export type PhotoView = { url: string; w: number; h: number } | null;

export type CatalogItem = {
  id: string;
  kind: "flower" | "wrapper" | "ribbon";
  name: string;
  price: number;
  color: string;
  isStandard: boolean;
  photo: PhotoView;
};

export type Composition = {
  flowers: Record<string, number>;
  wrapperId: string | null;
  ribbonId: string | null;
  doubleLayer: boolean;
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
  preview: string | null; // url фото готового букета или dataURL рендера
};
