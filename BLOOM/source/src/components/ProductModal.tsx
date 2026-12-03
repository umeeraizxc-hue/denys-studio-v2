import React, { useEffect, useId, useRef, useState } from 'react';
import { CARD_OPTIONS, PACKAGING_OPTIONS } from '../data/products';
import {
  BouquetSizeId,
  CardOptionId,
  PackagingOptionId,
  Product
} from '../types/catalog';
import {
  calculateUnitPrice,
  formatPriceUAH,
  getCardOption,
  getPackagingOption
} from '../utils/pricing';
import { CheckIcon, CloseIcon, InfoSealIcon } from './Icons';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    sizeId: BouquetSizeId,
    packagingId: PackagingOptionId,
    cardId: CardOptionId,
    cardText: string
  ) => void;
  onOpenCart: () => void;
}

const SIZE_ORDER: BouquetSizeId[] = ['S', 'M', 'L'];
const DEFAULT_CARD_SAMPLE =
  'Нехай цей день пахне свіжим ранком, світлом і теплом. Обіймаю тебе!';

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onOpenCart
}) => {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const [sizeId, setSizeId] = useState<BouquetSizeId>('M');
  const [packagingId, setPackagingId] = useState<PackagingOptionId>('signature-paper');
  const [cardId, setCardId] = useState<CardOptionId>('none');
  const [cardText, setCardText] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSizeId(product.defaultSize);
    setPackagingId(product.defaultPackaging);
    setCardId('none');
    setCardText('');
    setAddedFeedback(false);

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 20);

    return () => window.clearTimeout(timer);
  }, [product]);

  useEffect(() => {
    if (!product) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const currentSizeSpec = product.sizes[sizeId];
  const selectedPackaging = getPackagingOption(packagingId);
  const selectedCard = getCardOption(cardId);
  const liveTotalPrice = calculateUnitPrice(product, sizeId, packagingId, cardId);
  const trimmedGreeting = cardText.trim();

  const handleAdd = () => {
    onAddToCart(
      product,
      sizeId,
      packagingId,
      cardId,
      selectedCard.allowsCustomText ? cardText : ''
    );
    setAddedFeedback(true);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="product-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-top-bar">
          <div className="modal-top-meta">
            <span className="product-atelier-code">{product.atelierCode}</span>
            <span className="modal-category-pill">{product.categoryLabel}</span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Закрити вікно букета"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="product-modal-body">
          {/* Ліва колонка: Фотографія та пояснення щодо об'єму */}
          <div className="product-modal-media-col">
            <div className="product-modal-img-frame">
              <img
                src={product.imageDetail}
                alt={product.imageAlt}
                width="880"
                height="1100"
                className="product-modal-img"
              />
            </div>

            <div className="photo-honest-note">
              <InfoSealIcon size={18} className="photo-note-icon" />
              <p>
                <strong>Орієнтир об’єму:</strong> на знімку показано виконання у розмірі{' '}
                <strong>M</strong> у базовому пакуванні. Точна кількість стебел і діаметр
                для S, M та L вказані праворуч.
              </p>
            </div>

            <div className="modal-composition-box">
              <h3 className="modal-subhead">Рецептура та склад</h3>
              <ul className="modal-stem-list">
                {product.fullComposition.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="modal-story-text">{product.story}</p>
              <div className="modal-care-mini">
                <strong>Порада флориста:</strong> {product.careNote}
              </div>
            </div>
          </div>

          {/* Права колонка: Налаштування розміру, пакування, листівки та ціна */}
          <div className="product-modal-config-col">
            <div className="modal-header-block">
              <h2 id={titleId} className="modal-product-title">
                {product.title}
              </h2>
              <p className="modal-product-short">{product.shortComposition}</p>
            </div>

            {/* 1. Вибір розміру S / M / L */}
            <fieldset className="config-fieldset">
              <legend className="config-legend">1. Оберіть розмір букета</legend>
              <div className="size-selector-grid">
                {SIZE_ORDER.map((sKey) => {
                  const spec = product.sizes[sKey];
                  const isSelected = sizeId === sKey;
                  const sizePrice = product.basePrice + spec.priceDelta;
                  return (
                    <button
                      key={sKey}
                      type="button"
                      className={`size-option-card ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSizeId(sKey);
                        setAddedFeedback(false);
                      }}
                    >
                      <div className="size-option-top">
                        <span className="size-badge-letter">{spec.label}</span>
                        <strong className="size-option-price">
                          {formatPriceUAH(sizePrice)}
                        </strong>
                      </div>
                      <span className="size-option-stems">{spec.stemsDescription}</span>
                      <span className="size-option-dims">{spec.dimensions}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* 2. Варіанти пакування */}
            <fieldset className="config-fieldset">
              <legend className="config-legend">2. Оформлення та пакування</legend>
              <div className="radio-cards-stack">
                {PACKAGING_OPTIONS.map((pkg) => {
                  const isSelected = packagingId === pkg.id;
                  return (
                    <label
                      key={pkg.id}
                      className={`radio-option-card ${isSelected ? 'is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="bouquet-packaging"
                        value={pkg.id}
                        checked={isSelected}
                        onChange={() => {
                          setPackagingId(pkg.id);
                          setAddedFeedback(false);
                        }}
                      />
                      <div className="radio-option-content">
                        <div className="radio-option-header">
                          <span className="radio-option-title">{pkg.title}</span>
                          <span className="radio-option-delta">
                            {pkg.price === 0 ? 'У вартості' : `+${formatPriceUAH(pkg.price)}`}
                          </span>
                        </div>
                        <p className="radio-option-desc">{pkg.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* 3. Додавання листівки та живого прев'ю ручного підпису */}
            <fieldset className="config-fieldset">
              <legend className="config-legend">3. Листівка ручної роботи та підпис</legend>
              <div className="radio-cards-stack">
                {CARD_OPTIONS.map((card) => {
                  const isSelected = cardId === card.id;
                  return (
                    <label
                      key={card.id}
                      className={`radio-option-card ${isSelected ? 'is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="bouquet-card"
                        value={card.id}
                        checked={isSelected}
                        onChange={() => {
                          setCardId(card.id);
                          setAddedFeedback(false);
                        }}
                      />
                      <div className="radio-option-content">
                        <div className="radio-option-header">
                          <span className="radio-option-title">{card.title}</span>
                          <span className="radio-option-delta">
                            {card.price === 0 ? '0 грн' : `+${formatPriceUAH(card.price)}`}
                          </span>
                        </div>
                        <p className="radio-option-desc">{card.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {selectedCard.allowsCustomText && (
                <div className="greeting-live-studio">
                  <div className="card-text-field-wrap">
                    <label htmlFor="modal-card-greeting" className="field-label">
                      Ваш текст привітання (перенесемо пером на кремовий папір)
                    </label>
                    <textarea
                      id="modal-card-greeting"
                      className="form-textarea"
                      rows={3}
                      maxLength={200}
                      placeholder="Напишіть теплі слова для отримувача..."
                      value={cardText}
                      onChange={(e) => {
                        setCardText(e.target.value);
                        setAddedFeedback(false);
                      }}
                    />
                    <span className="char-counter">{cardText.length} / 200 символів</span>
                  </div>

                  {/* Реалістичне живе прев'ю листівки на бавовняному кремовому папері */}
                  <div
                    className={`handmade-card-preview ${
                      cardId === 'cotton-envelope' ? 'is-wax-sealed' : 'is-mini-tag'
                    }`}
                    aria-live="polite"
                    aria-label="Попередній вигляд листівки ручної роботи"
                  >
                    <div className="handmade-card-inner">
                      {cardId === 'mini-tag' && (
                        <span className="handmade-tag-eyelet" aria-hidden="true" />
                      )}
                      <div className="handmade-emboss-head">
                        <span className="handmade-emboss-brand">BLOOM ATELIER</span>
                        <span className="handmade-emboss-sub">KYIV · HANDWRITTEN NOTE</span>
                      </div>

                      <p
                        className={`handmade-live-script ${
                          trimmedGreeting ? 'has-user-text' : 'is-placeholder'
                        }`}
                      >
                        {trimmedGreeting || DEFAULT_CARD_SAMPLE}
                      </p>

                      <div className="handmade-card-foot">
                        <span className="handmade-paper-spec">
                          {trimmedGreeting
                            ? cardId === 'cotton-envelope'
                              ? 'Бавовняний папір · сургучна печатка'
                              : 'Щільний папір 350 г/м² на стрічці'
                            : 'Приклад каліграфії · введіть свій текст вище'}
                        </span>
                        {cardId === 'cotton-envelope' && (
                          <span className="handmade-wax-seal" aria-hidden="true" title="Сургучна печатка BLOOM">
                            B
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </fieldset>

            {/* Підсумок вартості та кнопка додавання в кошик */}
            <div className="modal-Purchase-summary">
              <div className="modal-price-breakdown">
                <div className="breakdown-line">
                  <span>Букет ({currentSizeSpec.label}):</span>
                  <span>
                    {formatPriceUAH(product.basePrice + currentSizeSpec.priceDelta)}
                  </span>
                </div>
                <div className="breakdown-line">
                  <span>Пакування ({selectedPackaging.title}):</span>
                  <span>
                    {selectedPackaging.price === 0
                      ? '0 грн'
                      : `+${formatPriceUAH(selectedPackaging.price)}`}
                  </span>
                </div>
                {cardId !== 'none' && (
                  <div className="breakdown-line">
                    <span>Листівка:</span>
                    <span>
                      {selectedCard.price === 0
                        ? '0 грн'
                        : `+${formatPriceUAH(selectedCard.price)}`}
                    </span>
                  </div>
                )}
                <div className="breakdown-total-line">
                  <span>Вартість комплектації:</span>
                  <strong className="modal-live-price" aria-live="polite">
                    {formatPriceUAH(liveTotalPrice)}
                  </strong>
                </div>
              </div>

              <div className="modal-cta-group">
                <button
                  type="button"
                  className="btn-primary modal-add-btn"
                  onClick={handleAdd}
                >
                  <CheckIcon size={18} />
                  <span>Додати в кошик · {formatPriceUAH(liveTotalPrice)}</span>
                </button>

                {addedFeedback && (
                  <div className="modal-added-banner" role="status" aria-live="polite">
                    <span>Букет у вибраній комплектації додано до кошика.</span>
                    <button
                      type="button"
                      className="open-cart-inline-link"
                      onClick={() => {
                        onClose();
                        onOpenCart();
                      }}
                    >
                      Оформити в кошику →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
