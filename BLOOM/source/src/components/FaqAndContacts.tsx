import React, { useState } from 'react';
import { FAQ_ITEMS } from '../data/products';
import { BloomBotanicalMark, ChevronDownIcon } from './Icons';

export const FaqAndContacts: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <>
      <section id="faq" className="faq-section reveal-section" aria-labelledby="faq-heading">
        <div className="container faq-layout">
          <div className="faq-intro-col">
            <span className="section-eyebrow">ЧАСТІ ЗАПИТАННЯ</span>
            <h2 id="faq-heading" className="section-title">
              Відповіді про <em>свіжість</em>, розміри та пакування
            </h2>
            <p className="faq-intro-text">
              Зібрали найважливіші деталі, про які запитують перед замовленням букета або
              композиції в капелюшній коробці.
            </p>
          </div>

          <div className="faq-accordion-col">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className={`faq-item ${isOpen ? 'is-open' : ''}`}
                >
                  <h3 className="faq-question-heading">
                    <button
                      type="button"
                      className="faq-trigger-btn"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                    >
                      <span>{item.question}</span>
                      <ChevronDownIcon
                        size={18}
                        className={`faq-chevron ${isOpen ? 'is-rotated' : ''}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={`faq-panel-${item.id}`}
                    className="faq-answer-wrap"
                    hidden={!isOpen}
                  >
                    <p className="faq-answer-text">{item.answer}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer id="contacts" className="site-footer" aria-labelledby="contacts-heading">
        <div className="container">
          <div className="contacts-panel">
            <div className="contacts-brand-col">
              <div className="footer-brand-row">
                <BloomBotanicalMark size={34} />
                <div>
                  <span className="footer-brand-name">BLOOM</span>
                  <span className="footer-brand-sub">КВІТКОВЕ АТЕЛЬЄ · КИЇВ</span>
                </div>
              </div>
              <h2 id="contacts-heading" className="contacts-title">
                Контакти та <em>графік роботи</em> майстерні
              </h2>
              <p className="contacts-demo-note">
                Завітайте до нашої майстерні на Золотих Воротах за свіжим оберемком або
                оформіть кур’єрську доставку в аквабоксі у зручний часовий інтервал.
              </p>
            </div>

            <div className="contacts-details-grid">
              <div className="contact-card">
                <span className="contact-card-label">АДРЕСА МАЙСТЕРНІ</span>
                <strong className="contact-card-value">
                  м. Київ, вул. Рейтарська, 21/13
                </strong>
                <span className="contact-card-hint">
                  Шоурум сезонного зрізу та пункт швидкого самовивозу
                </span>
              </div>

              <div className="contact-card">
                <span className="contact-card-label">ГРАФІК РОБОТИ</span>
                <strong className="contact-card-value">Щодня з 08:30 до 20:30</strong>
                <span className="contact-card-hint">
                  Приймання онлайн-замовлень через кошик — цілодобово
                </span>
              </div>

              <div className="contact-card">
                <span className="contact-card-label">ТЕЛЕФОН АТЕЛЬЄ</span>
                <strong className="contact-card-value">+380 (44) 338-14-20</strong>
                <span className="contact-card-hint">
                  Узгодження живого фото букета у Telegram та за телефоном
                </span>
              </div>

              <div className="contact-card">
                <span className="contact-card-label">ЕЛЕКТРОННА ПОШТА</span>
                <strong className="contact-card-value">hello@bloom-atelier.ua</strong>
                <span className="contact-card-hint">
                  Корпоративні замовлення та квітковий супровід подій
                </span>
              </div>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <div className="footer-legal-group">
              <p className="footer-copyright">© 2026 BLOOM Floral Atelier · Київ</p>
              <p className="footer-concept-disclaimer">
                Концепт-проєкт для портфоліо розробника. Бренд, ціни та розрахунки наведені
                для демонстрації можливостей розробки.
              </p>
            </div>
            <div className="footer-bottom-links">
              <a href="#top">На початок ↑</a>
              <a href="#catalog">Каталог</a>
              <a href="#quiz">Підбір букета</a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
