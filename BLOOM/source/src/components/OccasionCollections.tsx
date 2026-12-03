import React from 'react';
import { CURATED_COLLECTIONS } from '../data/products';
import { OccasionId } from '../types/catalog';

interface OccasionCollectionsProps {
  activeOccasion: OccasionId | null;
  onSelectCollection: (occasionId: OccasionId) => void;
}

export const OccasionCollections: React.FC<OccasionCollectionsProps> = ({
  activeOccasion,
  onSelectCollection
}) => {
  return (
    <section
      id="collections"
      className="collections-section reveal-section"
      aria-labelledby="collections-heading"
    >
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">ДОБІРКИ ЗА ПРИВОДОМ</span>
            <h2 id="collections-heading" className="section-title">
              Коли важливо влучити <em>в настрій</em>
            </h2>
          </div>
          <p className="section-header-note">
            Три редакційні сценарії від шеф-флориста — оберіть потрібну нагоду, щоб
            миттєво відфільтрувати вітрину вище.
          </p>
        </div>

        <div className="collections-bento-grid">
          {CURATED_COLLECTIONS.map((col) => {
            const isSelected = activeOccasion === col.id;

            return (
              <article
                key={col.id}
                className={`collection-card ${isSelected ? 'is-active' : ''}`}
              >
                <div className="collection-card-top">
                  <div className="collection-numeral-row">
                    <span className="collection-italic-num" aria-hidden="true">
                      {col.numeral}
                    </span>
                    <span className="collection-badge">{col.badge}</span>
                  </div>
                  <h3 className="collection-title">{col.title}</h3>
                  <p className="collection-subtitle">{col.subtitle}</p>
                </div>

                <dl className="collection-editorial-specs">
                  <div className="collection-spec-row">
                    <dt>ПАЛІТРА СЦЕНАРІЮ</dt>
                    <dd>
                      <span className="collection-swatches" aria-hidden="true">
                        {col.paletteSwatches.map((hex) => (
                          <i
                            key={hex}
                            className="collection-swatch-dot"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span>{col.paletteLabel}</span>
                    </dd>
                  </div>

                  <div className="collection-spec-row">
                    <dt>КЛЮЧОВІ КВІТИ</dt>
                    <dd>{col.botanicalNotes}</dd>
                  </div>

                  <div className="collection-spec-row">
                    <dt>ОРІЄНТОВНИЙ БЮДЖЕТ</dt>
                    <dd className="collection-budget-val">{col.budgetLabel}</dd>
                  </div>
                </dl>

                <div className="collection-card-footer">
                  <button
                    type="button"
                    className={`collection-filter-btn ${
                      isSelected ? 'btn-primary' : 'btn-outline'
                    }`}
                    onClick={() => {
                      onSelectCollection(col.id);
                      const el = document.getElementById('catalog');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <span>
                      {isSelected
                        ? 'Добірка активна у вітрині ✓'
                        : `Показати у вітрині (${col.productIds.length} букети)`}
                    </span>
                    {!isSelected && (
                      <span className="btn-arrow" aria-hidden="true">
                        ↗
                      </span>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
