import React from 'react';
import { bloomAsset } from '../data/products';
import { SparkleLeafIcon, StoreIcon, TruckIcon } from './Icons';

export const Hero: React.FC = () => {
  return (
    <section id="top" className="hero-section" aria-labelledby="hero-heading">
      <div className="container hero-grid">
        <div className="hero-copy-col">
          <div className="atelier-badge-row hero-anim-1">
            <span className="atelier-ticket">
              <SparkleLeafIcon size={14} />
              <span>КВІТКОВЕ АТЕЛЬЄ · РАНКОВА ПОСТАВКА</span>
            </span>
          </div>

          <h1 id="hero-heading" className="hero-title hero-anim-2">
            Живі квіти для <em>ваших людей</em>
          </h1>

          <p className="hero-lead hero-anim-3">
            Сезонні оберемки, архітектурні монобукети та композиції в капелюшних коробках.
            Збираємо квіти під замовлення без целофану, каліграфічно підписуємо листівки й
            відправляємо у вологозахисному аквабоксі з підживленням.
          </p>

          <div className="hero-cta-row hero-anim-4">
            <a href="#catalog" className="btn-primary hero-primary-btn">
              <span>Обрати букет</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </a>
            <a href="#quiz" className="hero-secondary-link">
              <span>Підібрати за 3 кроки</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div className="hero-showcase-col" aria-label="Сезонна обкладинка квіткового ательє BLOOM">
          <figure className="hero-editorial-cover">
            <div className="hero-arch-frame">
              <img
                src={bloomAsset('/images/hero-plum-vase.webp')}
                alt="Авторська композиція ательє BLOOM із темно-сливових кал, бордових жоржин, садових троянд, скабіози та сріблястого евкаліпта у вазі з травертину й димчастого скла"
                width="880"
                height="1100"
                className="hero-editorial-img"
                fetchPriority="high"
              />
            </div>
            <span className="hero-arch-ribbon">BLOOM ATELIER · СЕЗОННА СЕРІЯ</span>

            <figcaption className="hero-freshness-card">
              <div className="freshness-card-head">
                <SparkleLeafIcon size={15} />
                <span>СТАНДАРТ СВІЖОСТІ АТЕЛЬЄ</span>
              </div>
              <p className="freshness-card-facts">
                Поставка о 07:00 <span>·</span> Холодильна камера +5 °C <span>·</span> Живе фото перед виїздом
              </p>
            </figcaption>
          </figure>
        </div>

        <div
          className="hero-delivery-strip hero-anim-4"
          aria-label="Умови доставки та самовивозу"
        >
          <div className="hero-delivery-item">
            <div className="hero-delivery-icon">
              <TruckIcon size={18} />
            </div>
            <div>
              <strong className="hero-delivery-title">Доставка Києвом за 2 години</strong>
              <p className="hero-delivery-desc">
                200 грн або безкоштовно від 2 500 грн · в аквабоксі з водою
              </p>
            </div>
          </div>

          <div className="hero-delivery-item">
            <div className="hero-delivery-icon">
              <StoreIcon size={18} />
            </div>
            <div>
              <strong className="hero-delivery-title">Самовивіз із майстерні</strong>
              <p className="hero-delivery-desc">
                Готовність за 40 хвилин · вул. Рейтарська, 21/13
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
