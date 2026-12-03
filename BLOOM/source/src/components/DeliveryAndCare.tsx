import React from 'react';
import { CARE_STEPS } from '../data/products';
import { StoreIcon, TruckIcon } from './Icons';

export const DeliveryAndCare: React.FC = () => {
  return (
    <section
      id="delivery-care"
      className="delivery-care-section reveal-section"
      aria-labelledby="delivery-care-heading"
    >
      <div className="container">
        <div className="delivery-care-grid">
          {/* Лівий блок: Умови доставки та самовивозу */}
          <div className="delivery-box">
            <span className="section-eyebrow">ДОСТАВКА ТА САМОВИВІЗ · КИЇВ</span>
            <h2 id="delivery-care-heading" className="section-title">
              Дбайлива доставка <em>у воді</em> за 2 години
            </h2>
            <p className="delivery-intro">
              Усі зрізані букети транспортуються у тимчасовому аквабоксі з водою та
              захисному паперовому кофрі, тож квіти приїжджають свіжими за будь-якої погоди.
            </p>

            <div className="delivery-cards-stack">
              <div className="delivery-tier-card">
                <div className="delivery-tier-icon">
                  <TruckIcon size={20} />
                </div>
                <div>
                  <div className="delivery-tier-head">
                    <h3>Кур’єрська доставка по Києву</h3>
                    <span className="delivery-price-tag">200 грн / 0 грн від 2 500 грн</span>
                  </div>
                  <p>
                    Чотири часові інтервали щодня з 09:00 до 21:00. Для замовлень на суму
                    від 2 500 грн доставка містом безкоштовна.
                  </p>
                </div>
              </div>

              <div className="delivery-tier-card">
                <div className="delivery-tier-icon">
                  <StoreIcon size={20} />
                </div>
                <div>
                  <div className="delivery-tier-head">
                    <h3>Самовивіз із майстерні BLOOM</h3>
                    <span className="delivery-price-tag">Безкоштовно · за 40 хв</span>
                  </div>
                  <p>
                    Забрати готовий букет в аквабоксі можна за адресою: м. Київ, вул.
                    Рейтарська, 00 (щодня з 08:30 до 20:30).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Правий блок: Фірмова пам’ятка з догляду за квітами */}
          <aside className="care-card-sheet" aria-labelledby="care-sheet-heading">
            <div className="care-sheet-header">
              <span className="care-sheet-stamp">BLOOM CARE GUIDE · ПАМ’ЯТКА</span>
              <h2 id="care-sheet-heading" className="care-sheet-title">
                Як зберегти <em>свіжість квітів</em> удома
              </h2>
              <p className="care-sheet-sub">
                Таку друковану картку на бавовняному папері ми вкладаємо в кожен конверт із
                замовленням.
              </p>
            </div>

            <div className="care-steps-grid">
              {CARE_STEPS.map((item) => (
                <div key={item.step} className="care-step-card">
                  <span className="care-step-num">{item.step}</span>
                  <h3 className="care-step-title">{item.title}</h3>
                  <p className="care-step-text">{item.text}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
