import {
  BouquetSizeId,
  BudgetFilter,
  CardOptionId,
  CartItem,
  DeliveryMethod,
  PackagingOptionId,
  Product
} from '../types/catalog';
import { CARD_OPTIONS, PACKAGING_OPTIONS, PRODUCTS } from '../data/products';

export const FREE_DELIVERY_THRESHOLD = 2500;
export const STANDARD_DELIVERY_FEE = 200;

export function getPackagingOption(packagingId: PackagingOptionId) {
  return (
    PACKAGING_OPTIONS.find((item) => item.id === packagingId) ?? PACKAGING_OPTIONS[0]
  );
}

export function getCardOption(cardId: CardOptionId) {
  return CARD_OPTIONS.find((item) => item.id === cardId) ?? CARD_OPTIONS[0];
}

export function getProductById(productId: string): Product | undefined {
  return PRODUCTS.find((item) => item.id === productId);
}

/**
 * Розраховує повну вартість однієї одиниці букета з урахуванням розміру, пакування та листівки.
 */
export function calculateUnitPrice(
  product: Product,
  sizeId: BouquetSizeId,
  packagingId: PackagingOptionId,
  cardId: CardOptionId
): number {
  const sizeSpec = product.sizes[sizeId] ?? product.sizes.S;
  const packaging = getPackagingOption(packagingId);
  const card = getCardOption(cardId);
  return product.basePrice + sizeSpec.priceDelta + packaging.price + card.price;
}

/**
 * Створює унікальний ключ варіанта для кошика.
 * Різні розміри, пакування, тип листівки або текст вітання зберігаються окремими позиціями.
 */
export function buildCartVariantKey(
  productId: string,
  sizeId: BouquetSizeId,
  packagingId: PackagingOptionId,
  cardId: CardOptionId,
  cardText: string
): string {
  const normalizedText = cardId === 'none' ? '' : cardText.trim();
  return `${productId}::${sizeId}::${packagingId}::${cardId}::${normalizedText}`;
}

/**
 * Підраховує суму всіх товарів у кошику без урахування доставки.
 */
export function calculateCartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => {
    const product = getProductById(item.productId);
    if (!product) return sum;
    const unitPrice = calculateUnitPrice(
      product,
      item.sizeId,
      item.packagingId,
      item.cardId
    );
    return sum + unitPrice * item.quantity;
  }, 0);
}

/**
 * Розраховує вартість доставки залежно від суми замовлення та обраного способу отримання.
 */
export function calculateDeliveryFee(
  subtotal: number,
  deliveryMethod: DeliveryMethod
): number {
  if (subtotal <= 0) return 0;
  if (deliveryMethod === 'pickup') return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

/**
 * Повертає підсумковий розрахунок для кошика та оформлення замовлення.
 */
export function calculateOrderTotals(
  items: CartItem[],
  deliveryMethod: DeliveryMethod
) {
  const subtotal = calculateCartSubtotal(items);
  const deliveryFee = calculateDeliveryFee(subtotal, deliveryMethod);
  const total = subtotal + deliveryFee;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return {
    subtotal,
    deliveryFee,
    total,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    remainingForFreeDelivery
  };
}

/**
 * Форматує суму в гривнях із нерозривним пробілом між тисячами (наприклад, «1 650 грн»).
 */
export function formatPriceUAH(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} грн`;
}

/**
 * Коректні українські закінчення для лічильника товарів у каталозі:
 * 1 букет, 2–4 букети, 5–20 букетів, 21 букет і т.д.
 */
export function formatUkrainianBouquetCount(count: number): string {
  const abs = Math.abs(count);
  const mod100 = abs % 100;
  const mod10 = abs % 10;

  let noun = 'букетів';
  let verb = 'Знайдено';

  if (mod100 < 11 || mod100 > 19) {
    if (mod10 === 1) {
      noun = 'букет';
      verb = 'Знайдено';
    } else if (mod10 >= 2 && mod10 <= 4) {
      noun = 'букети';
      verb = 'Знайдено';
    }
  }

  return `${verb} ${count} ${noun}`;
}

/**
 * Коректні українські закінчення для кількості позицій у кошику.
 */
export function formatUkrainianItemCount(count: number): string {
  const abs = Math.abs(count);
  const mod100 = abs % 100;
  const mod10 = abs % 10;

  if (mod100 >= 11 && mod100 <= 19) {
    return `${count} букетів`;
  }
  if (mod10 === 1) {
    return `${count} букет`;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${count} букети`;
  }
  return `${count} букетів`;
}

/**
 * Перевіряє відповідність базової ціни букета обраному бюджетному діапазону.
 */
export function matchesBudgetFilter(price: number, budget: BudgetFilter): boolean {
  if (budget === 'all') return true;
  if (budget === 'under-1700') return price < 1700;
  if (budget === '1700-2400') return price >= 1700 && price <= 2400;
  if (budget === 'over-2400') return price > 2400;
  return true;
}

/**
 * Повертає поточну локальну дату у форматі YYYY-MM-DD.
 */
export function getTodayDateISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Перевіряє, що обрана дата не в минулому відносно сьогоднішньої дати.
 */
export function isDateTodayOrFuture(dateStr: string, todayStr = getTodayDateISO()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr >= todayStr;
}
