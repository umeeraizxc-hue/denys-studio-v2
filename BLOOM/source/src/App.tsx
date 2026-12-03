import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtelierSection } from './components/AtelierSection';
import { BouquetQuiz } from './components/BouquetQuiz';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { DeliveryAndCare } from './components/DeliveryAndCare';
import { FaqAndContacts } from './components/FaqAndContacts';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { OccasionCollections } from './components/OccasionCollections';
import { ProductModal } from './components/ProductModal';
import { PRODUCTS } from './data/products';
import {
  BouquetSizeId,
  BudgetFilter,
  CardOptionId,
  CartItem,
  CategoryFilter,
  OccasionId,
  PackagingOptionId,
  PaletteFilter,
  Product,
  SortOrder
} from './types/catalog';
import {
  buildCartVariantKey,
  calculateCartSubtotal,
  getProductById,
  matchesBudgetFilter
} from './utils/pricing';

const CART_STORAGE_KEY = 'bloom_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item.variantKey === 'string' &&
        typeof item.productId === 'string' &&
        Boolean(getProductById(item.productId)) &&
        (item.sizeId === 'S' || item.sizeId === 'M' || item.sizeId === 'L') &&
        typeof item.packagingId === 'string' &&
        typeof item.cardId === 'string' &&
        typeof item.cardText === 'string' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  // Фільтри каталогу
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [budget, setBudget] = useState<BudgetFilter>('all');
  const [palette, setPalette] = useState<PaletteFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [activeOccasion, setActiveOccasion] = useState<OccasionId | null>(null);

  // Стан кошика (зберігаються виключно товарні позиції та їхні налаштування)
  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);

  // Модальне вікно товару та кошик + повернення фокусу
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const modalTriggerRef = useRef<HTMLElement | null>(null);
  const cartTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ігноруємо помилки квоти сховища
    }
  }, [cartItems]);

  // Делікатне розкриття секцій при прокрутці через IntersectionObserver
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.reveal-section'));
    if (sections.length === 0) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      sections.forEach((sec) => sec.classList.add('is-visible'));
      return;
    }

    document.documentElement.classList.add('js-reveal');
    const vh = window.innerHeight || document.documentElement.clientHeight;
    sections.forEach((sec) => {
      if (sec.getBoundingClientRect().top < vh * 0.92) {
        sec.classList.add('is-visible');
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px 0px 0px' }
    );

    sections.forEach((sec) => {
      if (!sec.classList.contains('is-visible')) {
        observer.observe(sec);
      }
    });

    return () => observer.disconnect();
  }, []);

  const filteredProducts = useMemo(() => {
    const list = PRODUCTS.filter((product) => {
      if (category !== 'all' && product.category !== category) return false;
      if (!matchesBudgetFilter(product.basePrice, budget)) return false;
      if (palette !== 'all' && product.palette !== palette) return false;
      if (activeOccasion && !product.occasions.includes(activeOccasion)) return false;
      return true;
    });

    if (sortOrder === 'price-asc') {
      return [...list].sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortOrder === 'price-desc') {
      return [...list].sort((a, b) => b.basePrice - a.basePrice);
    }
    return list;
  }, [category, budget, palette, sortOrder, activeOccasion]);

  const totalCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const subtotal = useMemo(() => calculateCartSubtotal(cartItems), [cartItems]);

  const handleOpenProduct = useCallback(
    (product: Product, triggerEl?: HTMLElement | null) => {
      if (triggerEl) {
        modalTriggerRef.current = triggerEl;
      } else if (document.activeElement instanceof HTMLElement) {
        modalTriggerRef.current = document.activeElement;
      }
      setSelectedProduct(product);
    },
    []
  );

  const handleCloseProductModal = useCallback(() => {
    setSelectedProduct(null);
    const el = modalTriggerRef.current;
    if (el) {
      window.setTimeout(() => {
        el.focus({ preventScroll: true });
      }, 20);
    }
  }, []);

  const handleOpenCart = useCallback((triggerEl?: HTMLElement | null) => {
    if (triggerEl) {
      cartTriggerRef.current = triggerEl;
    } else if (document.activeElement instanceof HTMLElement) {
      cartTriggerRef.current = document.activeElement;
    }
    setIsCartOpen(true);
  }, []);

  const handleCloseCart = useCallback(() => {
    setIsCartOpen(false);
    const el = cartTriggerRef.current;
    if (el) {
      window.setTimeout(() => {
        el.focus({ preventScroll: true });
      }, 20);
    }
  }, []);

  const handleAddConfiguredToCart = useCallback(
    (
      product: Product,
      sizeId: BouquetSizeId,
      packagingId: PackagingOptionId,
      cardId: CardOptionId,
      cardText: string
    ) => {
      const normalizedCardText = cardId === 'none' ? '' : cardText.trim();
      const variantKey = buildCartVariantKey(
        product.id,
        sizeId,
        packagingId,
        cardId,
        normalizedCardText
      );

      setCartItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.variantKey === variantKey);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + 1
          };
          return updated;
        }
        return [
          ...prev,
          {
            variantKey,
            productId: product.id,
            sizeId,
            packagingId,
            cardId,
            cardText: normalizedCardText,
            quantity: 1
          }
        ];
      });
    },
    []
  );

  const handleQuickAddProduct = useCallback(
    (product: Product) => {
      handleAddConfiguredToCart(product, 'S', 'signature-paper', 'none', '');
    },
    [handleAddConfiguredToCart]
  );

  const handleUpdateQuantity = useCallback((variantKey: string, nextQty: number) => {
    setCartItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((item) => item.variantKey !== variantKey);
      }
      return prev.map((item) =>
        item.variantKey === variantKey ? { ...item, quantity: nextQty } : item
      );
    });
  }, []);

  const handleRemoveItem = useCallback((variantKey: string) => {
    setCartItems((prev) => prev.filter((item) => item.variantKey !== variantKey));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setCategory('all');
    setBudget('all');
    setPalette('all');
    setSortOrder('featured');
    setActiveOccasion(null);
  }, []);

  const handleSelectCollection = useCallback((occ: OccasionId) => {
    setCategory('all');
    setBudget('all');
    setPalette('all');
    setActiveOccasion((prev) => (prev === occ ? null : occ));
  }, []);

  const handleApplyQuizToCatalog = useCallback(
    (occ: OccasionId, nextBudget: BudgetFilter, nextPalette: PaletteFilter) => {
      setCategory('all');
      setActiveOccasion(occ);
      setBudget(nextBudget);
      setPalette(nextPalette);
      const catalogEl = document.getElementById('catalog');
      catalogEl?.scrollIntoView({ behavior: 'smooth' });
    },
    []
  );

  return (
    <div className="app-shell">
      <a href="#catalog" className="skip-to-content">
        Перейти до каталогу букетів
      </a>

      <Header
        totalCount={totalCount}
        subtotal={subtotal}
        onOpenCart={handleOpenCart}
      />

      <main>
        <Hero />

        <CatalogSection
          products={filteredProducts}
          category={category}
          budget={budget}
          palette={palette}
          sortOrder={sortOrder}
          activeOccasion={activeOccasion}
          onCategoryChange={setCategory}
          onBudgetChange={setBudget}
          onPaletteChange={setPalette}
          onSortChange={setSortOrder}
          onClearOccasion={() => setActiveOccasion(null)}
          onResetAll={handleResetAllFilters}
          onOpenProduct={handleOpenProduct}
          onQuickAdd={handleQuickAddProduct}
        />

        <OccasionCollections
          activeOccasion={activeOccasion}
          onSelectCollection={handleSelectCollection}
        />

        <BouquetQuiz
          onOpenProduct={handleOpenProduct}
          onQuickAdd={handleQuickAddProduct}
          onApplyToCatalog={handleApplyQuizToCatalog}
        />

        <AtelierSection />

        <DeliveryAndCare />

        <FaqAndContacts />
      </main>

      <ProductModal
        product={selectedProduct}
        onClose={handleCloseProductModal}
        onAddToCart={handleAddConfiguredToCart}
        onOpenCart={() => handleOpenCart()}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={handleCloseCart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </div>
  );
};
