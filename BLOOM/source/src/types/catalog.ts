export type ProductCategory = 'seasonal' | 'mono' | 'author' | 'box';
export type CategoryFilter = 'all' | ProductCategory;

export type ProductPalette = 'light' | 'plum' | 'warm' | 'fresh';
export type PaletteFilter = 'all' | ProductPalette;

export type BudgetFilter = 'all' | 'under-1700' | '1700-2400' | 'over-2400';

export type SortOrder = 'featured' | 'price-asc' | 'price-desc';

export type OccasionId = 'birthday' | 'thanks' | 'just-because' | 'romance';

export type BouquetSizeId = 'S' | 'M' | 'L';

export type PackagingOptionId = 'signature-paper' | 'linen-ribbon' | 'vase-set';

export type CardOptionId = 'none' | 'mini-tag' | 'cotton-envelope';

export type DeliveryMethod = 'delivery' | 'pickup';

export interface SizeOptionSpec {
  id: BouquetSizeId;
  label: string;
  stemsDescription: string;
  dimensions: string;
  priceDelta: number;
}

export interface PackagingOption {
  id: PackagingOptionId;
  title: string;
  description: string;
  price: number;
}

export interface CardOption {
  id: CardOptionId;
  title: string;
  description: string;
  price: number;
  allowsCustomText: boolean;
}

export interface Product {
  id: string;
  atelierCode: string;
  title: string;
  category: ProductCategory;
  categoryLabel: string;
  palette: ProductPalette;
  paletteLabel: string;
  paletteSwatch: string;
  basePrice: number;
  shortComposition: string;
  fullComposition: string[];
  story: string;
  careNote: string;
  imageCard: string;
  imageDetail: string;
  imageAlt: string;
  occasions: OccasionId[];
  quizNote: string;
  sizes: Record<BouquetSizeId, SizeOptionSpec>;
  defaultSize: BouquetSizeId;
  defaultPackaging: PackagingOptionId;
}

export interface CartItem {
  variantKey: string;
  productId: string;
  sizeId: BouquetSizeId;
  packagingId: PackagingOptionId;
  cardId: CardOptionId;
  cardText: string;
  quantity: number;
}

export interface CheckoutFormState {
  deliveryMethod: DeliveryMethod;
  deliveryDate: string;
  deliverySlot: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  buyerName: string;
  buyerPhone: string;
  comment: string;
}

export interface CompletedDemoOrder {
  orderNumber: string;
  createdAtLabel: string;
  items: Array<{
    variantKey: string;
    title: string;
    atelierCode: string;
    sizeLabel: string;
    packagingTitle: string;
    cardTitle: string;
    cardText: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  deliveryMethod: DeliveryMethod;
  deliveryDate: string;
  deliverySlot: string;
  deliveryAddress: string;
  recipientName: string;
  buyerName: string;
  buyerPhone: string;
  comment: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
}
