import React, { useEffect, useRef, useState } from 'react';
import {
  BUDGET_FILTERS,
  CATEGORY_FILTERS,
  CURATED_COLLECTIONS,
  PALETTE_FILTERS
} from '../data/products';
import {
  BudgetFilter,
  CategoryFilter,
  OccasionId,
  PaletteFilter,
  Product,
  SortOrder
} from '../types/catalog';
import {
  formatPriceUAH,
  formatUkrainianBouquetCount
} from '../utils/pricing';
import { CheckIcon, CloseIcon, FilterIcon } from './Icons';

interface CatalogSectionProps {
  products: Product[];
  category: CategoryFilter;
  budget: BudgetFilter;
  palette: PaletteFilter;
  sortOrder: SortOrder;
  activeOccasion: OccasionId | null;
  onCategoryChange: (cat: CategoryFilter) => void;
  onBudgetChange: (budget: BudgetFilter) => void;
  onPaletteChange: (palette: PaletteFilter) => void;
  onSortChange: (sort: SortOrder) => void;
  onClearOccasion: () => void;
  onResetAll: () => void;
  onOpenProduct: (product: Product, triggerEl?: HTMLElement | null) => void;
  onQuickAdd: (product: Product) => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  category,
  budget,
  palette,
  sortOrder,
  activeOccasion,
  onCategoryChange,
  onBudgetChange,
  onPaletteChange,
  onSortChange,
  onClearOccasion,
  onResetAll,
  onOpenProduct,
  onQuickAdd
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const filterToggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileFiltersOpen(false);
        filterToggleRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileFiltersOpen]);

  const hasActiveFilters =
    category !== 'all' ||
    budget !== 'all' ||
    palette !== 'all' ||
    sortOrder !== 'featured' ||
    activeOccasion !== null;

  const activeFiltersCount =
    (category !== 'all' ? 1 : 0) +
    (budget !== 'all' ? 1 : 0) +
    (palette !== 'all' ? 1 : 0) +
    (sortOrder !== 'featured' ? 1 : 0) +
    (activeOccasion !== null ? 1 : 0);

  const activeCollectionObj = activeOccasion
    ? CURATED_COLLECTIONS.find((c) => c.id === activeOccasion)
    : null;

  const handleQuickAddClick = (product: Product) => {
    onQuickAdd(product);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((prev) => (prev === product.id ? null : prev));
    }, 1600);
  };

  return (
    <section id="catalog" className="catalog-section reveal-section" aria-labelledby="catalog-heading">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">КАТАЛОГ АТЕЛЬЄ · 12 АВТОРСЬКИХ ПОЗИЦІЙ</span>
            <h2 id="catalog-heading" className="section-title">
              Вітрина <em>живих букетів</em> і композицій
            </h2>
          </div>
          <div className="catalog-counter-wrap">
            <span className="catalog-count-pill" aria-live="polite">
              {formatUkrainianBouquetCount(products.length)}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                className="reset-filters-inline-btn"
                onClick={onResetAll}
              >
                Скинути фільтри ×
              </button>
            )}
          </div>
        </div>

        {/* Швидкі вкладки категорій */}
        <div className="category-pills-bar" role="group" aria-label="Категорії букетів">
          {CATEGORY_FILTERS.map((cat) => {
            const isActive = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`category-pill ${isActive ? 'is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => onCategoryChange(cat.id)}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Мобільна кнопка відкриття додаткових фільтрів */}
        <div className="mobile-filter-bar">
          <button
            ref={filterToggleRef}
            type="button"
            className="mobile-filter-toggle-btn"
            aria-expanded={mobileFiltersOpen}
            aria-controls="catalog-filters-panel"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
          >
            <FilterIcon size={18} />
            <span>Фільтри та сортування</span>
            {activeFiltersCount > 0 && (
              <span className="mobile-filter-badge">{activeFiltersCount}</span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              className="mobile-reset-btn"
              onClick={onResetAll}
            >
              Скинути фільтри ×
            </button>
          )}
        </div>

        {/* Панель фільтрів (бюджет, палітра, сортування) */}
        <div
          id="catalog-filters-panel"
          className={`catalog-filters-panel ${mobileFiltersOpen ? 'is-open' : ''}`}
        >
          <div className="mobile-filters-sheet-head">
            <strong>Параметри фільтрації</strong>
            <button
              type="button"
              className="mobile-filters-x-btn"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Закрити панель фільтрів"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <div className="filters-grid">
            <div className="filter-group">
              <label htmlFor="filter-budget-select" className="filter-label">
                Бюджет (за базовий розмір S)
              </label>
              <select
                id="filter-budget-select"
                className="filter-select"
                value={budget}
                onChange={(e) => onBudgetChange(e.target.value as BudgetFilter)}
              >
                {BUDGET_FILTERS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <span className="filter-label" id="palette-group-label">
                Кольорова гама
              </span>
              <div
                className="palette-chips-row"
                role="group"
                aria-labelledby="palette-group-label"
              >
                {PALETTE_FILTERS.map((pal) => {
                  const isActive = palette === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      className={`palette-chip ${isActive ? 'is-active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => onPaletteChange(pal.id)}
                    >
                      <span
                        className="palette-dot"
                        style={{ background: pal.swatch }}
                        aria-hidden="true"
                      />
                      <span>{pal.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="filter-sort-select" className="filter-label">
                Сортування за ціною
              </label>
              <select
                id="filter-sort-select"
                className="filter-select"
                value={sortOrder}
                onChange={(e) => onSortChange(e.target.value as SortOrder)}
              >
                <option value="featured">За рекомендацією флориста</option>
                <option value="price-asc">Від доступніших до дорожчих</option>
                <option value="price-desc">Від дорожчих до доступніших</option>
              </select>
            </div>
          </div>

          <div className="mobile-filters-close-row">
            <button
              type="button"
              className="btn-secondary mobile-apply-filters-btn"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Показати ({formatUkrainianBouquetCount(products.length).toLowerCase()})
            </button>
          </div>
        </div>

        {/* Якщо активна добірка за приводом */}
        {activeCollectionObj && (
          <div className="active-occasion-banner" role="status">
            <div>
              <strong>Добірка «{activeCollectionObj.title}»:</strong>{' '}
              <span>{activeCollectionObj.subtitle}</span>
            </div>
            <button
              type="button"
              className="clear-occasion-btn"
              onClick={onClearOccasion}
            >
              <CloseIcon size={16} />
              <span>Показати всі нагоди</span>
            </button>
          </div>
        )}

        {/* Сітка товарів або порожній стан */}
        {products.length === 0 ? (
          <div className="catalog-empty-state" role="status" aria-live="polite">
            <span className="empty-state-tag">НІЧОГО НЕ ЗНАЙДЕНО</span>
            <h3 className="empty-state-title">
              За обраними параметрами букетів не знайдено
            </h3>
            <p className="empty-state-text">
              Спробуйте розширити діапазон бюджету, обрати іншу палітру або скинути
              встановлені фільтри, щоб переглянути всі 12 композицій каталогу.
            </p>
            <button type="button" className="btn-primary" onClick={onResetAll}>
              Скинути фільтри ×
            </button>
          </div>
        ) : (
          <div className="catalog-grid">
            {products.map((product) => {
              const isAdded = justAddedId === product.id;
              return (
                <article key={product.id} className="product-card">
                  <div className="product-card-media">
                    <button
                      type="button"
                      className="product-image-btn"
                      onClick={(e) => onOpenProduct(product, e.currentTarget)}
                      aria-label={`Відкрити детальний перегляд букета «${product.title}»`}
                    >
                      <img
                        src={product.imageCard}
                        alt={product.imageAlt}
                        width="880"
                        height="1100"
                        decoding="sync"
                        className="product-card-img"
                      />
                    </button>
                    <div className="product-card-badges">
                      <span className="product-atelier-code">{product.atelierCode}</span>
                      <span className="product-category-tag">{product.categoryLabel}</span>
                    </div>
                  </div>

                  <div className="product-card-body">
                    <div className="product-palette-line">
                      <span
                        className="product-palette-swatch"
                        style={{ backgroundColor: product.paletteSwatch }}
                        aria-hidden="true"
                      />
                      <span className="product-palette-name">{product.paletteLabel}</span>
                    </div>

                    <h3 className="product-card-title">
                      <button
                        type="button"
                        className="product-title-btn"
                        onClick={(e) => onOpenProduct(product, e.currentTarget)}
                      >
                        {product.title}
                      </button>
                    </h3>

                    <p className="product-card-composition">{product.shortComposition}</p>

                    <div className="product-card-footer">
                      <div className="product-price-block">
                        <span className="product-price-caption">Розмір S · базовий</span>
                        <strong className="product-price-value">
                          {formatPriceUAH(product.basePrice)}
                        </strong>
                      </div>

                      <div className="product-card-actions">
                        <button
                          type="button"
                          className="btn-outline product-details-btn"
                          onClick={(e) => onOpenProduct(product, e.currentTarget)}
                        >
                          Розмір і листівка
                        </button>
                        <button
                          type="button"
                          className={`btn-primary product-quick-add-btn ${
                            isAdded ? 'is-added' : ''
                          }`}
                          onClick={() => handleQuickAddClick(product)}
                          aria-label={`Швидко додати букет «${product.title}» (розмір S) у кошик за ${formatPriceUAH(
                            product.basePrice
                          )}`}
                        >
                          {isAdded ? (
                            <>
                              <CheckIcon size={16} />
                              <span>Додано</span>
                            </>
                          ) : (
                            <span>У кошик</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
