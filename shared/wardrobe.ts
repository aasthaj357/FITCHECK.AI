export const wardrobeCategoryIds = [
  "tops",
  "bottoms",
  "dresses-one-pieces",
  "ethnic-wear",
  "layers",
  "footwear",
  "accessories",
  "bags",
] as const;

export type WardrobeCategoryId = (typeof wardrobeCategoryIds)[number];

export const wardrobeCategories: Array<{
  id: WardrobeCategoryId;
  label: string;
  examples: string;
  icon: string;
}> = [
  {
    id: "tops",
    label: "Tops",
    examples: "T-shirts, shirts, blouses, kurtas, sweaters",
    icon: "Shirt",
  },
  {
    id: "bottoms",
    label: "Bottoms",
    examples: "Jeans, trousers, skirts, shorts, leggings",
    icon: "PanelsTopLeft",
  },
  {
    id: "dresses-one-pieces",
    label: "Dresses & one-pieces",
    examples: "Dresses, gowns, jumpsuits",
    icon: "Sparkles",
  },
  {
    id: "ethnic-wear",
    label: "Ethnic wear",
    examples: "Sarees, lehengas, salwar suits, anarkalis, dupattas",
    icon: "Star",
  },
  {
    id: "layers",
    label: "Layers",
    examples: "Jackets, blazers, coats, cardigans",
    icon: "Layers3",
  },
  {
    id: "footwear",
    label: "Footwear",
    examples: "Sneakers, heels, flats, boots, sandals",
    icon: "Footprints",
  },
  {
    id: "accessories",
    label: "Accessories",
    examples: "Jewellery, watches, belts, scarves, sunglasses",
    icon: "Gem",
  },
  {
    id: "bags",
    label: "Bags",
    examples: "Handbags, totes, backpacks, clutches, sling bags",
    icon: "ShoppingBag",
  },
];

export const wardrobeCategoryLabels: Record<WardrobeCategoryId, string> =
  Object.fromEntries(
    wardrobeCategories.map(category => [category.id, category.label])
  ) as Record<WardrobeCategoryId, string>;

export function wardrobeCategoryLabel(category: string): string {
  return category in wardrobeCategoryLabels
    ? wardrobeCategoryLabels[category as WardrobeCategoryId]
    : category;
}
