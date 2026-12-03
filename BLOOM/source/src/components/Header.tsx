import React, { useEffect, useRef, useState } from 'react';
import { BagIcon, BloomBotanicalMark, CloseIcon, MenuIcon } from './Icons';
import { formatPriceUAH } from '../utils/pricing';

interface HeaderProps {
  totalCount: number;
  subtotal: number;
  onOpenCart: (triggerEl?: HTMLElement | null) => void;
}

const NAV_LINKS = [
  { href: '#catalog', label: 'Каталог' },
  { href: '#collections', label: 'Добірки' },
  { href: '#quiz', label: 'Підбір букета' },
  { href: '#atelier', label: 'Майстерня' },
  { href: '#delivery-care', label: 'Доставка і догляд' },
  { href: '#faq', label: 'Питання' },
  { href: '#contacts', label: 'Контакти' }
];

export const Header: React.FC<HeaderProps> = ({
  totalCount,
  subtotal,
  onOpenCart
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        toggleBtnRef.current?.focus({ preventScroll: true });
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 1080) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  return (
    <header ref={headerRef} className="site-header">
      <div className="container header-inner">
        <a href="#top" className="brand-wordmark" aria-label="BLOOM — на початок сторінки">
          <BloomBotanicalMark size={32} className="brand-mark-svg" />
          <div className="brand-text-group">
            <span className="brand-logo-text">BLOOM</span>
            <span className="brand-subtag">КВІТКОВЕ АТЕЛЬЄ · КИЇВ</span>
          </div>
        </a>

        <nav className="desktop-nav" aria-label="Основна навігація">
          <ul className="nav-list">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="nav-link">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="cart-trigger-btn"
            onClick={(e) => onOpenCart(e.currentTarget)}
            aria-label={
              totalCount > 0
                ? `Відкрити кошик: ${totalCount} од. на суму ${formatPriceUAH(subtotal)}`
                : 'Відкрити кошик (порожній)'
            }
          >
            <BagIcon size={19} />
            <span className="cart-btn-label">Кошик</span>
            <span className="cart-count-badge" aria-live="polite">
              {totalCount}
            </span>
            {totalCount > 0 && (
              <span className="cart-subtotal-pill">{formatPriceUAH(subtotal)}</span>
            )}
          </button>

          <button
            ref={toggleBtnRef}
            type="button"
            className="mobile-menu-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Закрити меню' : 'Відкрити меню'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="mobile-nav-drawer"
          role="region"
          aria-label="Мобільне меню"
        >
          <nav aria-label="Мобільна навігація">
            <ul className="mobile-nav-list">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="mobile-nav-link"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mobile-nav-footer">
            <span className="atelier-seal-tag">ЩОДНЯ 08:30 – 20:30 · ВУЛ. РЕЙТАРСЬКА, 00</span>
          </div>
        </div>
      )}
    </header>
  );
};
