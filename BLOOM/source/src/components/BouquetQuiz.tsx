import React, { useMemo, useState } from 'react';
import { PRODUCTS } from '../data/products';
import {
  BudgetFilter,
  OccasionId,
  PaletteFilter,
  Product
} from '../types/catalog';
import { formatPriceUAH, matchesBudgetFilter } from '../utils/pricing';
import { CheckIcon, SparkleLeafIcon } from './Icons';

interface BouquetQuizProps {
  onOpenProduct: (product: Product, triggerEl?: HTMLElement | null) => void;
  onQuickAdd: (product: Product) => void;
  onApplyToCatalog?: (
    occasion: OccasionId,
    budget: BudgetFilter,
    palette: PaletteFilter
  ) => void;
}

const QUIZ_OCCASIONS: Array<{ id: OccasionId; label: string; hint: string }> = [
  {
    id: 'birthday',
    label: 'На день народження',
    hint: 'Виразні святкові букети та авторські форми'
  },
  {
    id: 'thanks',
    label: 'Подякувати',
    hint: 'Делікатні композиції та зручні коробки без потреби у вазі'
  },
  {
    id: 'romance',
    label: 'Особливій людині',
    hint: 'Ранункулюси, півонії та глибокі чуттєві відтінки'
  },
  {
    id: 'just-because',
    label: 'Без приводу / Для дому',
    hint: 'Стійкі сезонні квіти та затишні оберемки'
  }
];

const QUIZ_BUDGETS: Array<{ id: BudgetFilter; label: string; hint: string }> = [
  { id: 'under-1700', label: 'До 1 700 грн', hint: 'Камерні сезонні букети та бокси' },
  { id: '1700-2400', label: '1 700 – 2 400 грн', hint: 'Оптимальний вибір у каталозі' },
  { id: 'over-2400', label: 'Від 2 400 грн', hint: 'Преміальні півонії та скульптурні форми' },
  { id: 'all', label: 'Будь-який бюджет', hint: 'Покажемо найкращі збіги без обмежень' }
];

const QUIZ_PALETTES: Array<{
  id: PaletteFilter;
  label: string;
  swatch: string;
}> = [
  { id: 'light', label: 'Світла молочно-кремова', swatch: '#F2EAE0' },
  { id: 'plum', label: 'Глибока сливово-бордова', swatch: '#4B213D' },
  { id: 'warm', label: 'Тепла персиково-карамельна', swatch: '#D98566' },
  { id: 'fresh', label: 'Свіжа біло-зелена', swatch: '#6B997B' },
  { id: 'all', label: 'Довіряю флористу (будь-яка)', swatch: '#2B1626' }
];

export const BouquetQuiz: React.FC<BouquetQuizProps> = ({
  onOpenProduct,
  onQuickAdd,
  onApplyToCatalog
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [occasion, setOccasion] = useState<OccasionId>('birthday');
  const [budget, setBudget] = useState<BudgetFilter>('1700-2400');
  const [palette, setPalette] = useState<PaletteFilter>('all');
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const quizResults = useMemo(() => {
    // 1. Точний збіг за всіма 3 параметрами
    const strictMatches = PRODUCTS.filter((p) => {
      const occasionOk = p.occasions.includes(occasion);
      const budgetOk = matchesBudgetFilter(p.basePrice, budget);
      const paletteOk = palette === 'all' || p.palette === palette;
      return occasionOk && budgetOk && paletteOk;
    });

    if (strictMatches.length > 0) {
      return {
        exact: true,
        items: strictMatches.slice(0, 3)
      };
    }

    // 2. Якщо точний перетин порожній — підбираємо найближчі з каталогу за палітрою або бюджетом
    const scored = PRODUCTS.map((p) => {
      let score = 0;
      if (p.occasions.includes(occasion)) score += 3;
      if (palette === 'all' || p.palette === palette) score += 4;
      if (matchesBudgetFilter(p.basePrice, budget)) score += 3;
      return { product: p, score };
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry) => entry.product);

    return {
      exact: false,
      items: scored
    };
  }, [occasion, budget, palette]);

  const summaryPhrase = useMemo(() => {
    const occLabel =
      QUIZ_OCCASIONS.find((o) => o.id === occasion)?.label.toLowerCase() ?? '';
    const palLabel =
      palette === 'all'
        ? 'у збалансованій палітрі майстерні'
        : `у палітрі «${
            QUIZ_PALETTES.find((p) => p.id === palette)?.label.toLowerCase() ?? ''
          }»`;
    const budgetLabel =
      budget === 'all'
        ? 'у будь-якому бюджеті'
        : `у бюджеті «${QUIZ_BUDGETS.find((b) => b.id === budget)?.label}»`;

    if (quizResults.exact) {
      return `Підібрали букети з нашого каталогу для нагоди «${occLabel}» ${palLabel} (${budgetLabel}).`;
    }
    return `Точного перетину всіх трьох умов немає, тому показуємо найближчі букети з каталогу для нагоди «${occLabel}» ${palLabel}.`;
  }, [occasion, budget, palette, quizResults.exact]);

  const handleQuickAdd = (product: Product) => {
    onQuickAdd(product);
    setAddedProductId(product.id);
    window.setTimeout(() => {
      setAddedProductId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  };

  return (
    <section id="quiz" className="quiz-section reveal-section" aria-labelledby="quiz-heading">
      <div className="container">
        <div className="quiz-shell">
          <div className="quiz-left-col">
            <div className="atelier-badge-row">
              <span className="atelier-ticket">
                <SparkleLeafIcon size={14} />
                <span>ПОМІЧНИК ВИБОРУ · 3 КРОКИ</span>
              </span>
            </div>

            <h2 id="quiz-heading" className="section-title quiz-title">
              Швидкий підбір букета <em>за три кроки</em>
            </h2>
            <p className="quiz-lead">
              Вкажіть привід, орієнтовний бюджет і бажану гаму — ми відразу покажемо
              відповідні букети з нашої вітрини.
            </p>

            {/* Навігація за кроками */}
            <div className="quiz-steps-tabs" role="tablist" aria-label="Кроки підбору букета">
              <button
                id="quiz-tab-1"
                type="button"
                role="tab"
                aria-selected={step === 1}
                aria-controls="quiz-panel-1"
                className={`quiz-step-tab ${step === 1 ? 'is-active' : ''}`}
                onClick={() => setStep(1)}
              >
                <span className="step-num">01</span>
                <span>Привід</span>
              </button>
              <button
                id="quiz-tab-2"
                type="button"
                role="tab"
                aria-selected={step === 2}
                aria-controls="quiz-panel-2"
                className={`quiz-step-tab ${step === 2 ? 'is-active' : ''}`}
                onClick={() => setStep(2)}
              >
                <span className="step-num">02</span>
                <span>Бюджет</span>
              </button>
              <button
                id="quiz-tab-3"
                type="button"
                role="tab"
                aria-selected={step === 3}
                aria-controls="quiz-panel-3"
                className={`quiz-step-tab ${step === 3 ? 'is-active' : ''}`}
                onClick={() => setStep(3)}
              >
                <span className="step-num">03</span>
                <span>Палітра</span>
              </button>
            </div>

            {/* Крок 1: Привід */}
            <div
              id="quiz-panel-1"
              className="quiz-step-panel"
              role="tabpanel"
              aria-labelledby="quiz-tab-1"
              hidden={step !== 1}
            >
              <h3 className="quiz-step-heading">Крок 1. Для якого приводу обираєте квіти?</h3>
              <div className="quiz-options-grid">
                {QUIZ_OCCASIONS.map((item) => {
                  const isSelected = occasion === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`quiz-choice-btn ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => setOccasion(item.id)}
                    >
                      <strong>{item.label}</strong>
                      <span>{item.hint}</span>
                    </button>
                  );
                })}
              </div>
              <div className="quiz-step-nav">
                <span className="quiz-step-hint">
                  Оберіть привід і за бажанням уточніть бюджет або палітру
                </span>
                <button
                  type="button"
                  className="quiz-nav-next-btn"
                  onClick={() => setStep(2)}
                >
                  Далі: Бюджет →
                </button>
              </div>
            </div>

            {/* Крок 2: Бюджет */}
            <div
              id="quiz-panel-2"
              className="quiz-step-panel"
              role="tabpanel"
              aria-labelledby="quiz-tab-2"
              hidden={step !== 2}
            >
              <h3 className="quiz-step-heading">Крок 2. Який комфортний бюджет (за розмір S)?</h3>
              <div className="quiz-options-grid">
                {QUIZ_BUDGETS.map((item) => {
                  const isSelected = budget === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`quiz-choice-btn ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => setBudget(item.id)}
                    >
                      <strong>{item.label}</strong>
                      <span>{item.hint}</span>
                    </button>
                  );
                })}
              </div>
              <div className="quiz-step-nav">
                <button
                  type="button"
                  className="quiz-nav-link"
                  onClick={() => setStep(1)}
                >
                  ← Назад до вибору приводу
                </button>
                <button
                  type="button"
                  className="quiz-nav-next-btn"
                  onClick={() => setStep(3)}
                >
                  Далі: Палітра →
                </button>
              </div>
            </div>

            {/* Крок 3: Палітра */}
            <div
              id="quiz-panel-3"
              className="quiz-step-panel"
              role="tabpanel"
              aria-labelledby="quiz-tab-3"
              hidden={step !== 3}
            >
              <h3 className="quiz-step-heading">Крок 3. Якій палітрі віддаєте перевагу?</h3>
              <div className="quiz-palette-list">
                {QUIZ_PALETTES.map((item) => {
                  const isSelected = palette === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`quiz-palette-btn ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => setPalette(item.id)}
                    >
                      <span
                        className="quiz-palette-swatch"
                        style={{ backgroundColor: item.swatch }}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="quiz-step-nav">
                <button
                  type="button"
                  className="quiz-nav-link"
                  onClick={() => setStep(2)}
                >
                  ← Назад до вибору бюджету
                </button>
                {onApplyToCatalog && (
                  <button
                    type="button"
                    className="quiz-nav-next-btn"
                    onClick={() => onApplyToCatalog(occasion, budget, palette)}
                  >
                    Показати в каталозі ↑
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Права колонка: Живі результати з існуючого каталогу */}
          <div className="quiz-results-col" aria-live="polite">
            <div className="quiz-results-header">
              <span className="quiz-results-badge">
                РЕКОМЕНДАЦІЯ З КАТАЛОГУ ({quizResults.items.length})
              </span>
              <p className="quiz-explanation-phrase">{summaryPhrase}</p>
            </div>

            <div className="quiz-cards-list">
              {quizResults.items.map((product) => {
                const isAdded = addedProductId === product.id;
                return (
                  <article key={product.id} className="quiz-result-card">
                    <img
                      src={product.imageCard}
                      alt={product.imageAlt}
                      width="160"
                      height="200"
                      className="quiz-result-img"
                    />
                    <div className="quiz-result-content">
                      <div className="quiz-result-meta">
                        <span>{product.atelierCode}</span>
                        <span>·</span>
                        <span>{product.categoryLabel}</span>
                      </div>
                      <h3 className="quiz-result-title">{product.title}</h3>
                      <p className="quiz-result-why">{product.quizNote}</p>
                      <div className="quiz-result-bottom">
                        <strong className="quiz-result-price">
                          від {formatPriceUAH(product.basePrice)}
                        </strong>
                        <div className="quiz-result-btns">
                          <button
                            type="button"
                            className="btn-outline quiz-btn-sm"
                            onClick={(e) => onOpenProduct(product, e.currentTarget)}
                          >
                            Детальніше
                          </button>
                          <button
                            type="button"
                            className="btn-primary quiz-btn-sm"
                            onClick={() => handleQuickAdd(product)}
                          >
                            {isAdded ? (
                              <>
                                <CheckIcon size={15} />
                                <span>У кошику</span>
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
          </div>
        </div>
      </div>
    </section>
  );
};
