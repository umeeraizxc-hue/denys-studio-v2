import React from 'react';
import { bloomAsset } from '../data/products';
import { SparkleLeafIcon } from './Icons';

export const AtelierSection: React.FC = () => {
  return (
    <section id="atelier" className="atelier-section reveal-section" aria-labelledby="atelier-heading">
      <div className="container">
        <div className="atelier-layout">
          <div className="atelier-photo-column">
            <div className="atelier-photo-frame">
              <img
                src={bloomAsset('/images/florist-process.webp')}
                alt="Руки флориста в лляному фартусі за дерев’яним столом перев’язують букет із темно-сливової скабіози, кремових троянд та евкаліпта репсовою стрічкою"
                width="1040"
                height="780"
                decoding="sync"
                className="atelier-process-img"
              />
              <div className="atelier-passport-tag" aria-label="Стандарт пакування ательє">
                <div className="passport-tag-top">
                  <span>BLOOM ATELIER KYIV</span>
                  <span>КОНТРОЛЬ СВІЖОСТІ</span>
                </div>
                <div className="passport-tag-grid">
                  <div>
                    <small>ЗРІЗ СТЕБЕЛ</small>
                    <strong>За 15 хв до виїзду</strong>
                  </div>
                  <div>
                    <small>ТРАНСПОРТУВАННЯ</small>
                    <strong>Аквабокс + Chrysal</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="atelier-text-column">
            <span className="section-eyebrow">РОБОТА ФЛОРИСТА · МАЙСТЕРНЯ BLOOM</span>
            <h2 id="atelier-heading" className="section-title">
              Збираємо букети <em>на замовлення</em>, а не тримаємо на вітрині тижнями
            </h2>
            <p className="atelier-description">
              У нашій майстерні немає готових букетів, які стоять на полицях кілька днів.
              Кожну композицію флорист збирає зі свіжої поставки в холодильній камері при
              температурі +5 °C безпосередньо перед відправленням.
            </p>

            <div className="atelier-pillars-list">
              <div className="atelier-pillar-item">
                <span className="pillar-number">01</span>
                <div>
                  <h3 className="pillar-title">Чиста ботанічна архітектура</h3>
                  <p className="pillar-text">
                    Комбінуємо живі садові квіти за висотою та фактурою так, щоб кожен
                    бутон мав простір для розкриття у вазі.
                  </p>
                </div>
              </div>

              <div className="atelier-pillar-item">
                <span className="pillar-number">02</span>
                <div>
                  <h3 className="pillar-title">Фірмове пакування без целофану</h3>
                  <p className="pillar-text">
                    Використовуємо вологостійку матову кальку, тиш’ю молочного кольору,
                    небілений льон і стрічки з фірмовою биркою ательє.
                  </p>
                </div>
              </div>

              <div className="atelier-pillar-item">
                <span className="pillar-number">03</span>
                <div>
                  <h3 className="pillar-title">Живе фото букета перед виїздом</h3>
                  <p className="pillar-text">
                    Знімаємо зібраний букет при денному світлі в майстерні й погоджуємо з
                    вами перед передачею кур’єру.
                  </p>
                </div>
              </div>
            </div>

            <div className="atelier-signature-seal">
              <SparkleLeafIcon size={18} />
              <span>
                До кожного замовлення додаємо друковану картку догляду та пакетик
                підживлення Chrysal.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
