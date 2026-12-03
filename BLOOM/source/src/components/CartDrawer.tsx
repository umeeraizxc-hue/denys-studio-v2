import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CartItem,
  CheckoutFormState,
  CompletedDemoOrder,
  DeliveryMethod
} from '../types/catalog';
import {
  calculateOrderTotals,
  calculateUnitPrice,
  formatPriceUAH,
  formatUkrainianItemCount,
  getCardOption,
  getPackagingOption,
  getProductById,
  getTodayDateISO,
  isDateTodayOrFuture
} from '../utils/pricing';
import {
  CheckIcon,
  CloseIcon,
  StoreIcon,
  TrashIcon,
  TruckIcon
} from './Icons';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (variantKey: string, nextQty: number) => void;
  onRemoveItem: (variantKey: string) => void;
  onClearCart: () => void;
}

interface FormErrors {
  deliveryDate?: string;
  deliveryAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  buyerName?: string;
  buyerPhone?: string;
}

const DELIVERY_SLOTS = [
  '09:00 – 12:00',
  '12:00 – 15:00',
  '15:00 – 18:00',
  '18:00 – 21:00'
];

function formatDateUA(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'дд.мм.рррр';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function isValidUkrainianOrIntlPhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^[+\d\s()\-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart
}) => {
  const drawerTitleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  const todayISO = getTodayDateISO();

  // Особисті дані та адреса зберігаються виключно в оперативному стані компонента і НІКОЛИ не записуються у localStorage
  const [formState, setFormState] = useState<CheckoutFormState>(() => ({
    deliveryMethod: 'delivery',
    deliveryDate: getTodayDateISO(),
    deliverySlot: DELIVERY_SLOTS[1],
    recipientName: '',
    recipientPhone: '',
    deliveryAddress: '',
    buyerName: '',
    buyerPhone: '',
    comment: ''
  }));

  const [errors, setErrors] = useState<FormErrors>({});
  const [completedOrder, setCompletedOrder] = useState<CompletedDemoOrder | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 20);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totals = calculateOrderTotals(items, formState.deliveryMethod);
  const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);

  const handleFieldChange = <K extends keyof CheckoutFormState>(
    key: K,
    value: CheckoutFormState[K]
  ) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};
    const currentToday = getTodayDateISO();
    let firstInvalidId: string | null = null;

    if (!formState.deliveryDate.trim()) {
      nextErrors.deliveryDate = 'Оберіть дату отримання замовлення.';
      firstInvalidId = firstInvalidId ?? 'checkout-date';
    } else if (!isDateTodayOrFuture(formState.deliveryDate, currentToday)) {
      nextErrors.deliveryDate =
        'Не можна обрати минулу дату. Вкажіть сьогоднішню або майбутню дату.';
      firstInvalidId = firstInvalidId ?? 'checkout-date';
    }

    if (formState.deliveryMethod === 'delivery') {
      if (formState.deliveryAddress.trim().length < 5) {
        nextErrors.deliveryAddress = 'Вкажіть вулицю, номер будинку та під’їзд або офіс.';
        firstInvalidId = firstInvalidId ?? 'checkout-address';
      }
      if (formState.recipientName.trim().length < 2) {
        nextErrors.recipientName = 'Вкажіть ім’я отримувача букета.';
        firstInvalidId = firstInvalidId ?? 'checkout-recipient-name';
      }
      if (!isValidUkrainianOrIntlPhone(formState.recipientPhone)) {
        nextErrors.recipientPhone = 'Вкажіть коректний номер телефону (не менше 10 цифр).';
        firstInvalidId = firstInvalidId ?? 'checkout-recipient-phone';
      }
    }

    if (formState.buyerName.trim().length < 2) {
      nextErrors.buyerName = 'Вкажіть ваше ім’я для зв’язку.';
      firstInvalidId = firstInvalidId ?? 'checkout-buyer-name';
    }
    if (!isValidUkrainianOrIntlPhone(formState.buyerPhone)) {
      nextErrors.buyerPhone = 'Вкажіть коректний номер телефону (не менше 10 цифр).';
      firstInvalidId = firstInvalidId ?? 'checkout-buyer-phone';
    }

    setErrors(nextErrors);
    if (firstInvalidId) {
      window.setTimeout(() => {
        document.getElementById(firstInvalidId!)?.focus();
      }, 10);
      return false;
    }
    return true;
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!validateForm()) return;

    const orderItems = items
      .map((cartItem) => {
        const product = getProductById(cartItem.productId);
        if (!product) return null;
        const sizeSpec = product.sizes[cartItem.sizeId] ?? product.sizes.S;
        const pkg = getPackagingOption(cartItem.packagingId);
        const card = getCardOption(cartItem.cardId);
        const unitPrice = calculateUnitPrice(
          product,
          cartItem.sizeId,
          cartItem.packagingId,
          cartItem.cardId
        );
        return {
          variantKey: cartItem.variantKey,
          title: product.title,
          atelierCode: product.atelierCode,
          sizeLabel: sizeSpec.label,
          packagingTitle: pkg.title,
          cardTitle: card.title,
          cardText: cartItem.cardText,
          quantity: cartItem.quantity,
          unitPrice,
          lineTotal: unitPrice * cartItem.quantity
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const demoOrder: CompletedDemoOrder = {
      orderNumber: `BLM-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAtLabel: new Date().toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      items: orderItems,
      deliveryMethod: formState.deliveryMethod,
      deliveryDate: formatDateUA(formState.deliveryDate),
      deliverySlot: formState.deliverySlot,
      deliveryAddress:
        formState.deliveryMethod === 'delivery'
          ? formState.deliveryAddress.trim()
          : 'м. Київ, вул. Рейтарська, 21/13 (самовивіз із майстерні)',
      recipientName:
        formState.deliveryMethod === 'delivery'
          ? formState.recipientName.trim()
          : formState.buyerName.trim(),
      buyerName: formState.buyerName.trim(),
      buyerPhone: formState.buyerPhone.trim(),
      comment: formState.comment.trim(),
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      total: totals.total
    };

    setCompletedOrder(demoOrder);
    onClearCart();
    setFormState({
      deliveryMethod: 'delivery',
      deliveryDate: getTodayDateISO(),
      deliverySlot: DELIVERY_SLOTS[1],
      recipientName: '',
      recipientPhone: '',
      deliveryAddress: '',
      buyerName: '',
      buyerPhone: '',
      comment: ''
    });
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={drawerRef}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={drawerTitleId}
      >
        <div className="cart-drawer-header">
          <div>
            <span className="drawer-eyebrow">ВАШЕ ЗАМОВЛЕННЯ · BLOOM</span>
            <h2 id={drawerTitleId} className="drawer-title">
              {completedOrder
                ? `Замовлення ${completedOrder.orderNumber}`
                : items.length > 0
                ? `Кошик (${formatUkrainianItemCount(totalUnits)})`
                : 'Кошик порожній'}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Закрити кошик"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="cart-drawer-content">
          {/* Стан 1: Замовлення щойно оформлено (Чесне тестове повідомлення) */}
          {completedOrder ? (
            <div className="demo-order-confirmation" role="status" aria-live="polite">
              <div className="demo-honest-alert">
                <div className="demo-alert-badge">
                  <CheckIcon size={18} />
                  <span>ТЕСТОВУ ЗАЯВКУ ПЕРЕВІРЕНО · ДАНІ НЕ ПЕРЕДАЮТЬСЯ</span>
                </div>
                <p className="demo-alert-text">
                  Це концепт-проєкт для портфоліо розробника: введена інформація нікуди не
                  надсилається, не зберігається у <code>localStorage</code>, а оплата не
                  стягується.
                </p>
              </div>

              <div className="order-summary-sheet">
                <div className="order-sheet-meta">
                  <div>
                    <small>НОМЕР ЗАМОВЛЕННЯ</small>
                    <strong>{completedOrder.orderNumber}</strong>
                  </div>
                  <div>
                    <small>СПОСІБ ОТРИМАННЯ</small>
                    <strong>
                      {completedOrder.deliveryMethod === 'delivery'
                        ? 'Доставка кур’єром'
                        : 'Самовивіз із майстерні'}
                    </strong>
                  </div>
                  <div>
                    <small>ДАТА ТА ЧАС</small>
                    <strong>
                      {completedOrder.deliveryDate} · {completedOrder.deliverySlot}
                    </strong>
                  </div>
                  <div>
                    <small>АДРЕСА / ПУНКТ</small>
                    <strong>{completedOrder.deliveryAddress}</strong>
                  </div>
                </div>

                <h3 className="order-sheet-subhead">Склад замовлення</h3>
                <ul className="order-sheet-items">
                  {completedOrder.items.map((line) => (
                    <li key={line.variantKey} className="order-sheet-item">
                      <div>
                        <strong>
                          {line.title} × {line.quantity} шт.
                        </strong>
                        <span>Розмір: {line.sizeLabel}</span>
                        <span>Пакування: {line.packagingTitle}</span>
                        <span>Листівка: {line.cardTitle}</span>
                        {line.cardText && (
                          <span className="order-sheet-greeting">
                            Підпис: «{line.cardText}»
                          </span>
                        )}
                      </div>
                      <strong className="order-sheet-line-price">
                        {formatPriceUAH(line.lineTotal)}
                      </strong>
                    </li>
                  ))}
                </ul>

                <div className="order-sheet-totals">
                  <div className="sheet-total-row">
                    <span>Сума букетів:</span>
                    <span>{formatPriceUAH(completedOrder.subtotal)}</span>
                  </div>
                  <div className="sheet-total-row">
                    <span>Доставка:</span>
                    <span>
                      {completedOrder.deliveryFee === 0
                        ? '0 грн (безкоштовно)'
                        : formatPriceUAH(completedOrder.deliveryFee)}
                    </span>
                  </div>
                  <div className="sheet-total-row is-grand">
                    <span>Разом за розрахунком:</span>
                    <strong>{formatPriceUAH(completedOrder.total)}</strong>
                  </div>
                </div>
              </div>

              <div className="demo-confirmation-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setCompletedOrder(null);
                    onClose();
                    const catalogEl = document.getElementById('catalog');
                    catalogEl?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Повернутися до каталогу
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            /* Стан 2: Порожній кошик */
            <div className="cart-empty-state">
              <span className="empty-state-tag">КОШИК ПОРОЖНІЙ</span>
              <h3 className="cart-empty-title">Ви ще не додали жодного букета</h3>
              <p className="cart-empty-text">
                Перегляньте сезонні оберемки, монобукети або композиції в капелюшних
                коробках у нашому каталозі.
              </p>
              <a
                href="#catalog"
                className="btn-primary"
                onClick={() => {
                  onClose();
                }}
              >
                Перейти до каталогу
              </a>
            </div>
          ) : (
            /* Стан 3: Список товарів у кошику та форма оформлення */
            <div className="cart-active-layout">
              {formState.deliveryMethod === 'delivery' && (
                <div className="free-delivery-banner">
                  {totals.remainingForFreeDelivery > 0 ? (
                    <span>
                      До безкоштовної доставки кур’єром по Києву залишилося{' '}
                      <strong>{formatPriceUAH(totals.remainingForFreeDelivery)}</strong>{' '}
                      (безкоштовно від 2 500 грн).
                    </span>
                  ) : (
                    <span>
                      ✓ Для вашого замовлення діє <strong>безкоштовна доставка</strong> по
                      Києву.
                    </span>
                  )}
                </div>
              )}

              {/* Список позицій кошика */}
              <ul className="cart-items-list" aria-label="Товари у кошику">
                {items.map((item) => {
                  const product = getProductById(item.productId);
                  if (!product) return null;

                  const sizeSpec = product.sizes[item.sizeId] ?? product.sizes.S;
                  const pkg = getPackagingOption(item.packagingId);
                  const card = getCardOption(item.cardId);
                  const unitPrice = calculateUnitPrice(
                    product,
                    item.sizeId,
                    item.packagingId,
                    item.cardId
                  );
                  const lineTotal = unitPrice * item.quantity;

                  return (
                    <li key={item.variantKey} className="cart-item-card">
                      <div className="cart-item-header">
                        <img
                          src={product.imageCard}
                          alt={product.imageAlt}
                          width="72"
                          height="90"
                          className="cart-item-thumb"
                        />
                        <div className="cart-item-heading-group">
                          <span className="cart-item-code">{product.atelierCode}</span>
                          <h3 className="cart-item-title">{product.title}</h3>
                          <span className="cart-item-unit-badge">
                            {formatPriceUAH(unitPrice)} / од.
                          </span>
                        </div>
                        <button
                          type="button"
                          className="cart-remove-btn"
                          onClick={() => onRemoveItem(item.variantKey)}
                          aria-label={`Видалити «${product.title}» (${sizeSpec.label}) із кошика`}
                        >
                          <TrashIcon size={18} />
                        </button>
                      </div>

                      <ul className="cart-item-specs">
                        <li>
                          <strong>Розмір:</strong> {sizeSpec.label}
                        </li>
                        <li>
                          <strong>Пакування:</strong> {pkg.title}
                        </li>
                        <li>
                          <strong>Листівка:</strong> {card.title}
                        </li>
                        {item.cardId !== 'none' && item.cardText.trim() && (
                          <li className="cart-item-greeting">
                            <strong>Текст вітання:</strong> «{item.cardText.trim()}»
                          </li>
                        )}
                      </ul>

                      <div className="cart-item-bottom">
                        <div
                          className="qty-stepper"
                          role="group"
                          aria-label={`Кількість для «${product.title}»`}
                        >
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() =>
                              onUpdateQuantity(item.variantKey, item.quantity - 1)
                            }
                            aria-label="Зменшити кількість"
                          >
                            −
                          </button>
                          <span className="qty-value" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() =>
                              onUpdateQuantity(item.variantKey, item.quantity + 1)
                            }
                            aria-label="Збільшити кількість"
                          >
                            +
                          </button>
                        </div>

                        <div className="cart-item-price-col">
                          <span className="cart-total-label">Сума:</span>
                          <strong className="cart-line-price">
                            {formatPriceUAH(lineTotal)}
                          </strong>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Форма оформлення замовлення */}
              <form
                className="checkout-form"
                noValidate
                onSubmit={handleSubmitOrder}
                aria-label="Оформлення замовлення"
              >
                <h3 className="checkout-section-title">Оформлення отримання</h3>

                {/* Перемикач: Доставка або Самовивіз */}
                <fieldset className="checkout-fieldset">
                  <legend className="field-label">Спосіб отримання</legend>
                  <div className="delivery-method-toggle">
                    <button
                      type="button"
                      className={`method-toggle-btn ${
                        formState.deliveryMethod === 'delivery' ? 'is-active' : ''
                      }`}
                      aria-pressed={formState.deliveryMethod === 'delivery'}
                      onClick={() =>
                        handleFieldChange('deliveryMethod', 'delivery' as DeliveryMethod)
                      }
                    >
                      <TruckIcon size={18} />
                      <div>
                        <strong>Доставка кур’єром</strong>
                        <span>
                          {totals.subtotal >= totals.freeDeliveryThreshold
                            ? 'Безкоштовно'
                            : '200 грн по Києву'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className={`method-toggle-btn ${
                        formState.deliveryMethod === 'pickup' ? 'is-active' : ''
                      }`}
                      aria-pressed={formState.deliveryMethod === 'pickup'}
                      onClick={() =>
                        handleFieldChange('deliveryMethod', 'pickup' as DeliveryMethod)
                      }
                    >
                      <StoreIcon size={18} />
                      <div>
                        <strong>Самовивіз із майстерні</strong>
                        <span>0 грн · вул. Рейтарська, 21/13</span>
                      </div>
                    </button>
                  </div>
                </fieldset>

                {/* Дата та інтервал отримання */}
                <div className="form-row-2">
                  <div className="form-field">
                    <label htmlFor="checkout-date" className="field-label">
                      Дата отримання *
                    </label>
                    <div className="bloom-date-shell">
                      <input
                        id="checkout-date"
                        type="date"
                        min={todayISO}
                        required
                        className={`form-input bloom-date-input ${
                          errors.deliveryDate ? 'has-error' : ''
                        }`}
                        value={formState.deliveryDate}
                        aria-invalid={Boolean(errors.deliveryDate)}
                        aria-describedby={
                          errors.deliveryDate ? 'err-delivery-date' : undefined
                        }
                        onClick={(e) => {
                          const target = e.currentTarget as HTMLInputElement & {
                            showPicker?: () => void;
                          };
                          try {
                            target.showPicker?.();
                          } catch {
                            // Ігноруємо у браузерах без showPicker
                          }
                        }}
                        onChange={(e) => handleFieldChange('deliveryDate', e.target.value)}
                      />
                      <span
                        className={`bloom-date-visual ${
                          formState.deliveryDate ? 'has-value' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {formatDateUA(formState.deliveryDate)}
                      </span>
                    </div>
                    {errors.deliveryDate && (
                      <span id="err-delivery-date" className="field-error" role="alert">
                        {errors.deliveryDate}
                      </span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="checkout-slot" className="field-label">
                      Часовий інтервал
                    </label>
                    <select
                      id="checkout-slot"
                      className="form-input"
                      value={formState.deliverySlot}
                      onChange={(e) => handleFieldChange('deliverySlot', e.target.value)}
                    >
                      {DELIVERY_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Поля адреси та отримувача (тільки при доставці) */}
                {formState.deliveryMethod === 'delivery' && (
                  <div className="delivery-only-fields">
                    <div className="form-field">
                      <label htmlFor="checkout-address" className="field-label">
                        Адреса доставки у Києві *
                      </label>
                      <input
                        id="checkout-address"
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="Вулиця, номер будинку, під’їзд / офіс"
                        className={`form-input ${
                          errors.deliveryAddress ? 'has-error' : ''
                        }`}
                        value={formState.deliveryAddress}
                        aria-invalid={Boolean(errors.deliveryAddress)}
                        aria-describedby={
                          errors.deliveryAddress ? 'err-delivery-address' : undefined
                        }
                        onChange={(e) =>
                          handleFieldChange('deliveryAddress', e.target.value)
                        }
                      />
                      {errors.deliveryAddress && (
                        <span
                          id="err-delivery-address"
                          className="field-error"
                          role="alert"
                        >
                          {errors.deliveryAddress}
                        </span>
                      )}
                    </div>

                    <div className="form-row-2">
                      <div className="form-field">
                        <label htmlFor="checkout-recipient-name" className="field-label">
                          Ім’я отримувача *
                        </label>
                        <input
                          id="checkout-recipient-name"
                          type="text"
                          required
                          autoComplete="off"
                          placeholder="Кому вручаємо букет"
                          className={`form-input ${
                            errors.recipientName ? 'has-error' : ''
                          }`}
                          value={formState.recipientName}
                          aria-invalid={Boolean(errors.recipientName)}
                          aria-describedby={
                            errors.recipientName ? 'err-recipient-name' : undefined
                          }
                          onChange={(e) =>
                            handleFieldChange('recipientName', e.target.value)
                          }
                        />
                        {errors.recipientName && (
                          <span
                            id="err-recipient-name"
                            className="field-error"
                            role="alert"
                          >
                            {errors.recipientName}
                          </span>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="checkout-recipient-phone" className="field-label">
                          Телефон отримувача *
                        </label>
                        <input
                          id="checkout-recipient-phone"
                          type="tel"
                          inputMode="tel"
                          required
                          autoComplete="off"
                          placeholder="+380 (__) ___-__-__"
                          className={`form-input ${
                            errors.recipientPhone ? 'has-error' : ''
                          }`}
                          value={formState.recipientPhone}
                          aria-invalid={Boolean(errors.recipientPhone)}
                          aria-describedby={
                            errors.recipientPhone ? 'err-recipient-phone' : undefined
                          }
                          onChange={(e) =>
                            handleFieldChange('recipientPhone', e.target.value)
                          }
                        />
                        {errors.recipientPhone && (
                          <span
                            id="err-recipient-phone"
                            className="field-error"
                            role="alert"
                          >
                            {errors.recipientPhone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Контакти покупця */}
                <div className="form-row-2">
                  <div className="form-field">
                    <label htmlFor="checkout-buyer-name" className="field-label">
                      Ваше ім’я (замовник) *
                    </label>
                    <input
                      id="checkout-buyer-name"
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="Як до вас звертатися"
                      className={`form-input ${errors.buyerName ? 'has-error' : ''}`}
                      value={formState.buyerName}
                      aria-invalid={Boolean(errors.buyerName)}
                      aria-describedby={errors.buyerName ? 'err-buyer-name' : undefined}
                      onChange={(e) => handleFieldChange('buyerName', e.target.value)}
                    />
                    {errors.buyerName && (
                      <span id="err-buyer-name" className="field-error" role="alert">
                        {errors.buyerName}
                      </span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="checkout-buyer-phone" className="field-label">
                      Ваш телефон (для живого фото) *
                    </label>
                    <input
                      id="checkout-buyer-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="off"
                      placeholder="+380 (__) ___-__-__"
                      className={`form-input ${errors.buyerPhone ? 'has-error' : ''}`}
                      value={formState.buyerPhone}
                      aria-invalid={Boolean(errors.buyerPhone)}
                      aria-describedby={errors.buyerPhone ? 'err-buyer-phone' : undefined}
                      onChange={(e) => handleFieldChange('buyerPhone', e.target.value)}
                    />
                    {errors.buyerPhone && (
                      <span id="err-buyer-phone" className="field-error" role="alert">
                        {errors.buyerPhone}
                      </span>
                    )}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="checkout-comment" className="field-label">
                    Коментар до замовлення (код домофона, побажання)
                  </label>
                  <textarea
                    id="checkout-comment"
                    className="form-textarea"
                    rows={2}
                    placeholder="Наприклад: не телефонувати отримувачу заздалегідь, код 42К"
                    value={formState.comment}
                    onChange={(e) => handleFieldChange('comment', e.target.value)}
                  />
                </div>

                {/* Підсумковий розрахунок вартості з окремо вказаною доставкою */}
                <div className="checkout-totals-box" aria-live="polite">
                  <div className="checkout-total-row">
                    <span>Сума букетів ({formatUkrainianItemCount(totalUnits)}):</span>
                    <strong>{formatPriceUAH(totals.subtotal)}</strong>
                  </div>
                  <div className="checkout-total-row">
                    <span>
                      {formState.deliveryMethod === 'delivery'
                        ? 'Доставка кур’єром по Києву:'
                        : 'Самовивіз із майстерні:'}
                    </span>
                    <strong>
                      {totals.deliveryFee === 0
                        ? '0 грн (безкоштовно)'
                        : formatPriceUAH(totals.deliveryFee)}
                    </strong>
                  </div>
                  <div className="checkout-total-row is-grand-total">
                    <span>Разом до сплати:</span>
                    <strong className="grand-total-amount">
                      {formatPriceUAH(totals.total)}
                    </strong>
                  </div>
                </div>

                <button type="submit" className="btn-primary checkout-submit-btn">
                  <span>Оформити замовлення · {formatPriceUAH(totals.total)}</span>
                  <span className="btn-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
