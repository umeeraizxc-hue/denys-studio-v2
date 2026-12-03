/* ==========================================================================
   KORA — Головна клієнтська логіка (app.js)
   Повна двостороння синхронізація: Hero ↔ План зали ↔ Меню ↔ Шторка ↔ Бронювання
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.KORA_DATA;
  if (!DATA) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* Централізований стан застосунку */
  const state = {
    heroMode: 'morning',
    floorTime: '09:30',
    partyGroup: 2, // 2 -> 1-2 гості, 4 -> 3-4 гості, 6 -> 5-6 гостей
    zoneFilter: 'all',
    selectedTableId: 'T-02',
    previewTableId: null,
    fpZoomScale: 1.45,
    menuCategory: 'all',
    activeDiets: new Set(),
    fulfillment: 'table', // 'table' | 'takeaway'
    cart: [], // [{ itemId, qty, slicing: 'whole' | 'sliced' }]
    activeOverlay: null, // 'mobile-menu' | 'drawer' | 'modal' | null
    lastTrigger: null,
    toastTimer: null
  };

  /* Утиліти української мови та форматування */
  function pluralizeLoaves(n) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return `${n} хлібин`;
    if (last === 1) return `${n} хлібина`;
    if (last >= 2 && last <= 4) return `${n} хлібини`;
    return `${n} хлібин`;
  }

  function pluralizeLoavesUpper(n) {
    return pluralizeLoaves(n).toUpperCase();
  }

  function pluralizeItems(n) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return `${n} позицій`;
    if (last === 1) return `${n} позиція`;
    if (last >= 2 && last <= 4) return `${n} позиції`;
    return `${n} позицій`;
  }

  function pluralizeGuests(n) {
    const num = Number(n);
    if (num === 1) return '1 гість';
    if (num >= 2 && num <= 4) return `${num} гості`;
    return `${num} гостей`;
  }

  function formatPrice(uah) {
    return `${Number(uah).toLocaleString('uk-UA')}\u00A0₴`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveAsset(path) {
    return (window.KORA_ASSETS && window.KORA_ASSETS[path]) || path;
  }

  /* Пошук сутностей */
  function getSlotById(slotId) {
    return DATA.timeSlots.find((s) => s.id === slotId) || DATA.timeSlots[0];
  }

  function getTableById(tableId) {
    return DATA.tables.find((t) => t.id === tableId) || null;
  }

  function getMenuItemById(itemId) {
    return DATA.menuItems.find((m) => m.id === itemId) || null;
  }

  function getTableStatus(table, slotId, partyGroup) {
    const slot = getSlotById(slotId);
    if (slot.bookedTables.includes(table.id)) {
      return 'booked';
    }
    if (table.maxCapacity < partyGroup) {
      return 'too-small';
    }
    return 'free';
  }

  function findBestFreeTable(slotId, partyGroup, preferredZone) {
    const freeTables = DATA.tables.filter(
      (t) => getTableStatus(t, slotId, partyGroup) === 'free'
    );
    if (!freeTables.length) return null;
    if (preferredZone && preferredZone !== 'all') {
      const zoneMatch = freeTables.find((t) => t.zone === preferredZone);
      if (zoneMatch) return zoneMatch;
    }
    // Підбираємо найближчий за місткістю, щоб не віддавати стіл на 6 двох гостям без потреби
    freeTables.sort((a, b) => a.maxCapacity - b.maxCapacity);
    return freeTables[0];
  }

  function ensureValidSelectedTable() {
    if (!state.selectedTableId) return;
    const current = getTableById(state.selectedTableId);
    if (!current || getTableStatus(current, state.floorTime, state.partyGroup) !== 'free') {
      const replacement = findBestFreeTable(state.floorTime, state.partyGroup, state.zoneFilter);
      state.selectedTableId = replacement ? replacement.id : null;
    }
  }

  /* --------------------------------------------------------------------------
     Синхронізація висоти sticky-шапки та scroll-padding-top
     -------------------------------------------------------------------------- */
  function syncHeaderOffset() {
    if (window.innerWidth > 1150 && state.activeOverlay === 'mobile-menu') {
      closeAllOverlays({ restoreFocus: false });
    }
    const header = document.getElementById('site-header');
    if (!header) return;
    const h = Math.ceil(header.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--scroll-offset', `${h + 16}px`);
  }

  /* --------------------------------------------------------------------------
     Тост-повідомлення
     -------------------------------------------------------------------------- */
  function showToast(message) {
    const toast = document.getElementById('live-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  /* --------------------------------------------------------------------------
     1. Жива телеметрія печі та лічильник хлібин у партії 16:00
     -------------------------------------------------------------------------- */
  function getRemainingBatchCount(batch) {
    if (!batch.linkedItemId) return batch.stockCount;
    const inCart = state.cart
      .filter((c) => c.itemId === batch.linkedItemId)
      .reduce((acc, c) => acc + c.qty, 0);
    return Math.max(1, batch.stockCount - inCart);
  }

  function renderTelemetryBar() {
    const liveEl = document.getElementById('telemetry-live-text');
    if (!liveEl) return;
    const batch1600 = DATA.bakeryBatches.find((b) => b.id === 'batch-1600');
    const reservedTartines = state.cart
      .filter((c) => c.itemId === 'podil-tartine' || c.itemId === 'focaccia-rosemary')
      .reduce((acc, c) => acc + c.qty, 0);
    const left = Math.max(1, (batch1600 ? batch1600.stockCount : 5) - reservedTartines);
    liveEl.textContent = `ДРОВ’ЯНА ПІЧ ${DATA.telemetry.ovenTempC} °C · НАСТУПНА ПАРТІЯ ТАРТИНУ О ${DATA.telemetry.nextBatchTime} (ЗАЛИШИЛОСЬ ${pluralizeLoavesUpper(left)})`;
  }

  /* --------------------------------------------------------------------------
     2. HERO: Перемикач атмосфери «Ранок / Вечір»
     -------------------------------------------------------------------------- */
  function setHeroMode(mode, options = { syncSections: true }) {
    const modeData = DATA.heroModes[mode];
    if (!modeData) return;
    state.heroMode = mode;

    const hero = document.getElementById('hero');
    if (hero) hero.setAttribute('data-hero-mode', mode);

    document.querySelectorAll('[data-mode-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-mode-btn') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const eyebrow = document.getElementById('hero-eyebrow');
    const title = document.getElementById('hero-title');
    const lead = document.getElementById('hero-lead');
    const primaryCta = document.getElementById('hero-primary-cta');
    const secondaryCta = document.getElementById('hero-secondary-cta');
    const capCode = document.getElementById('hero-caption-code');
    const capTemp = document.getElementById('hero-caption-temp');
    const heroImg = document.getElementById('hero-img');

    if (eyebrow) eyebrow.textContent = modeData.eyebrow;
    if (title) title.textContent = modeData.title;
    if (lead) lead.textContent = modeData.lead;
    if (primaryCta) primaryCta.textContent = modeData.primaryCta;
    if (secondaryCta) secondaryCta.textContent = modeData.secondaryCta;
    if (capCode) capCode.textContent = modeData.captionCode;
    if (capTemp) capTemp.textContent = modeData.captionTemp;

    if (heroImg) {
      const nextSrc = resolveAsset(modeData.image);
      if (heroImg.getAttribute('src') !== nextSrc) {
        heroImg.setAttribute('src', nextSrc);
      }
      heroImg.setAttribute('alt', modeData.imageAlt);
    }

    if (options.syncSections) {
      // Синхронізуємо рекомендований слот плану зали та форми
      state.floorTime = modeData.recommendedSlot;
      hideFloorplanBanner();
      ensureValidSelectedTable();
      syncBookingTimeSelect(state.floorTime);

      // Синхронізуємо активну вкладку меню нижче
      state.menuCategory = modeData.recommendedMenuTab;

      renderFloorplanAll();
      renderMenuAll();
      renderDrawer();
      renderScenarioSummary();
    }
  }

  /* --------------------------------------------------------------------------
     3. ВАУ-ФІШКА №1: Архітектурний план зали (#floorplan)
     -------------------------------------------------------------------------- */
  function hideFloorplanBanner() {
    const banner = document.getElementById('fp-feedback-banner');
    if (banner) {
      banner.hidden = true;
      banner.innerHTML = '';
    }
  }

  function showBookedFeedback(table) {
    const banner = document.getElementById('fp-feedback-banner');
    if (!banner) return;
    banner.hidden = false;
    banner.innerHTML = `
      <div>
        <strong>Стіл ${escapeHtml(table.id)} («${escapeHtml(table.name)}») зайнято на ${escapeHtml(state.floorTime)}.</strong>
        Оберіть будь-який вільний підсвічений стіл на схемі або перевірте інший часовий слот.
      </div>
    `;
  }

  function showCapacityFeedback(table) {
    const banner = document.getElementById('fp-feedback-banner');
    if (!banner) return;

    const fittingTable = findBestFreeTable(state.floorTime, state.partyGroup, state.zoneFilter);
    const neededGroup = table.maxCapacity <= 2 ? 2 : table.maxCapacity <= 4 ? 4 : 6;
    const neededGroupObj = DATA.partySizes.find((p) => p.id === neededGroup) || DATA.partySizes[0];

    banner.hidden = false;
    banner.innerHTML = `
      <div>
        <strong>Стіл ${escapeHtml(table.id)} розрахований на ${escapeHtml(table.capacityLabel)}.</strong>
        Для обраної кількості гостей радимо просторіший стіл або зміну кількості гостей:
      </div>
      <div class="fp-feedback-banner__actions">
        ${
          fittingTable
            ? `<button type="button" class="fp-inline-btn" data-fp-suggest-table="${escapeHtml(fittingTable.id)}">
                 Обрати стіл ${escapeHtml(fittingTable.id)} (${escapeHtml(fittingTable.capacityLabel)})
               </button>`
            : ''
        }
        <button type="button" class="fp-inline-btn" data-fp-adjust-party="${neededGroup}" data-fp-target-table="${escapeHtml(table.id)}">
          Змінити на «${escapeHtml(neededGroupObj.label)}» і обрати ${escapeHtml(table.id)}
        </button>
      </div>
    `;
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function buildChairsForTable(g, table) {
    const s = table.svg;
    const chairs = [];
    if (s.shape === 'circle') {
      // 2 стільці ліворуч і праворуч біля вікна
      chairs.push({ x: s.cx - s.r - 12, y: s.cy - 11, w: 8, h: 22, rx: 4 });
      chairs.push({ x: s.cx + s.r + 4, y: s.cy - 11, w: 8, h: 22, rx: 4 });
    } else if (table.id === 'T-03') {
      // 2 високі крісла біля шеф-стійки праворуч/знизу
      chairs.push({ x: s.x + 18, y: s.y + s.h + 5, w: 22, h: 9, rx: 4 });
      chairs.push({ x: s.x + 54, y: s.y + s.h + 5, w: 22, h: 9, rx: 4 });
    } else if (s.shape === 'ellipse') {
      // 4 стільці навколо овального столу
      chairs.push({ x: s.cx - 32, y: s.cy - s.ry - 10, w: 22, h: 7, rx: 3 });
      chairs.push({ x: s.cx + 10, y: s.cy - s.ry - 10, w: 22, h: 7, rx: 3 });
      chairs.push({ x: s.cx - 32, y: s.cy + s.ry + 3, w: 22, h: 7, rx: 3 });
      chairs.push({ x: s.cx + 10, y: s.cy + s.ry + 3, w: 22, h: 7, rx: 3 });
    } else if (s.shape === 'rect') {
      if (table.maxCapacity <= 2) {
        chairs.push({ x: s.x + s.w / 2 - 12, y: s.y - 10, w: 24, h: 7, rx: 3 });
        chairs.push({ x: s.x + s.w / 2 - 12, y: s.y + s.h + 3, w: 24, h: 7, rx: 3 });
      } else if (table.maxCapacity <= 4) {
        chairs.push({ x: s.x + 20, y: s.y - 10, w: 26, h: 7, rx: 3 });
        chairs.push({ x: s.x + s.w - 46, y: s.y - 10, w: 26, h: 7, rx: 3 });
        chairs.push({ x: s.x + 20, y: s.y + s.h + 3, w: 26, h: 7, rx: 3 });
        chairs.push({ x: s.x + s.w - 46, y: s.y + s.h + 3, w: 26, h: 7, rx: 3 });
      } else {
        // 6 гостей (T-07, T-08)
        const step = s.w / 3;
        for (let i = 0; i < 3; i++) {
          chairs.push({ x: s.x + i * step + (step - 24) / 2, y: s.y - 10, w: 24, h: 7, rx: 3 });
          chairs.push({ x: s.x + i * step + (step - 24) / 2, y: s.y + s.h + 3, w: 24, h: 7, rx: 3 });
        }
      }
    }

    chairs.forEach((c) => {
      g.appendChild(
        createSvgEl('rect', {
          class: 'fp-table-chair',
          x: c.x.toFixed(1),
          y: c.y.toFixed(1),
          width: c.w,
          height: c.h,
          rx: c.rx
        })
      );
    });
  }

  function renderFloorplanControls() {
    const timeWrap = document.getElementById('fp-time-buttons');
    const partyWrap = document.getElementById('fp-party-buttons');
    const zoneWrap = document.getElementById('fp-zone-buttons');

    if (timeWrap) {
      timeWrap.innerHTML = DATA.timeSlots
        .map((slot) => {
          const active = slot.id === state.floorTime;
          return `<button type="button" class="fp-chip ${active ? 'is-active' : ''}" data-fp-time="${escapeHtml(slot.id)}" aria-pressed="${active}">
            ${escapeHtml(slot.label)}
          </button>`;
        })
        .join('');
    }

    if (partyWrap) {
      partyWrap.innerHTML = DATA.partySizes
        .map((p) => {
          const active = p.id === state.partyGroup;
          return `<button type="button" class="fp-chip ${active ? 'is-active' : ''}" data-fp-party="${p.id}" aria-pressed="${active}">
            ${escapeHtml(p.label)}
          </button>`;
        })
        .join('');
    }

    if (zoneWrap) {
      zoneWrap.innerHTML = DATA.zones
        .map((z) => {
          const active = z.id === state.zoneFilter;
          return `<button type="button" class="fp-chip ${active ? 'is-active' : ''}" data-fp-zone="${escapeHtml(z.id)}" aria-pressed="${active}">
            ${escapeHtml(z.label)}
          </button>`;
        })
        .join('');
    }

    // Підсвітка зон на SVG
    document.querySelectorAll('.fp-zone-region').forEach((reg) => {
      const z = reg.getAttribute('data-zone-region');
      if (state.zoneFilter === 'all') {
        reg.classList.remove('is-zone-highlighted', 'is-zone-dimmed');
      } else {
        reg.classList.toggle('is-zone-highlighted', z === state.zoneFilter);
        reg.classList.toggle('is-zone-dimmed', z !== state.zoneFilter);
      }
    });
  }

  function renderFloorplanSvg() {
    const layer = document.getElementById('fp-tables-layer');
    if (!layer) return;
    layer.innerHTML = '';

    DATA.tables.forEach((table) => {
      const status = getTableStatus(table, state.floorTime, state.partyGroup);
      const isSelected = state.selectedTableId === table.id && status === 'free';
      const isPreviewed = state.previewTableId === table.id && status === 'free';
      const isZoneMuted = state.zoneFilter !== 'all' && table.zone !== state.zoneFilter && !isSelected;

      const classes = ['fp-table-node', `is-${status}`];
      if (isSelected) classes.push('is-selected');
      if (isPreviewed) classes.push('is-previewed');
      if (isZoneMuted) classes.push('is-zone-muted');

      const s = table.svg;
      let cx, cy, hitX, hitY, hitW, hitH;

      if (s.shape === 'circle') {
        cx = s.cx;
        cy = s.cy;
        hitW = Math.max(116, s.r * 2 + 24);
        hitH = Math.max(98, s.r * 2 + 20);
        hitX = cx - hitW / 2;
        hitY = cy - hitH / 2;
      } else if (s.shape === 'ellipse') {
        cx = s.cx;
        cy = s.cy;
        hitW = Math.max(120, s.rx * 2 + 16);
        hitH = Math.max(96, s.ry * 2 + 16);
        hitX = cx - hitW / 2;
        hitY = cy - hitH / 2;
      } else {
        cx = s.x + s.w / 2;
        cy = s.y + s.h / 2;
        hitW = Math.max(116, s.w + 16);
        hitH = Math.max(96, s.h + 20);
        hitX = cx - hitW / 2;
        hitY = cy - hitH / 2;
      }

      const statusLabelUk =
        status === 'booked'
          ? `Зайнято на ${state.floorTime}`
          : status === 'too-small'
          ? `До ${table.maxCapacity} ос.`
          : table.capacityLabel;

      const g = createSvgEl('g', {
        class: classes.join(' '),
        'data-table-id': table.id,
        role: 'button',
        tabindex: '0',
        'aria-disabled': status === 'booked' ? 'true' : 'false',
        'aria-pressed': isSelected ? 'true' : 'false',
        'aria-label': `Стіл ${table.id}, ${table.name}, ${table.zoneLabel}, ${statusLabelUk}`
      });

      // Розширена зона натискання (>= 48x48 CSS px на будь-якому екрані)
      g.appendChild(
        createSvgEl('rect', {
          class: 'fp-table-hit',
          x: hitX.toFixed(1),
          y: hitY.toFixed(1),
          width: hitW.toFixed(1),
          height: hitH.toFixed(1),
          rx: 14
        })
      );

      buildChairsForTable(g, table);

      // Контур обраного столу (halo) та сама стільниця
      if (s.shape === 'circle') {
        g.appendChild(createSvgEl('circle', { class: 'fp-table-halo', cx, cy, r: s.r + 7 }));
        g.appendChild(createSvgEl('circle', { class: 'fp-table-surface', cx, cy, r: s.r }));
      } else if (s.shape === 'ellipse') {
        g.appendChild(createSvgEl('ellipse', { class: 'fp-table-halo', cx, cy, rx: s.rx + 7, ry: s.ry + 7 }));
        g.appendChild(createSvgEl('ellipse', { class: 'fp-table-surface', cx, cy, rx: s.rx, ry: s.ry }));
      } else {
        g.appendChild(
          createSvgEl('rect', {
            class: 'fp-table-halo',
            x: s.x - 6,
            y: s.y - 6,
            width: s.w + 12,
            height: s.h + 12,
            rx: (s.rx || 12) + 4
          })
        );
        g.appendChild(
          createSvgEl('rect', {
            class: 'fp-table-surface',
            x: s.x,
            y: s.y,
            width: s.w,
            height: s.h,
            rx: s.rx || 12
          })
        );
      }

      const codeText = createSvgEl('text', {
        class: 'fp-table-code',
        x: cx,
        y: cy - 3,
        'text-anchor': 'middle'
      });
      codeText.textContent = table.id;
      g.appendChild(codeText);

      const subText = createSvgEl('text', {
        class: 'fp-table-sub',
        x: cx,
        y: cy + 12,
        'text-anchor': 'middle'
      });
      subText.textContent = status === 'booked' ? 'Зайнято' : `до ${table.maxCapacity} ос.`;
      g.appendChild(subText);

      // Події миші, клавіатури та кліку
      g.addEventListener('mouseenter', () => {
        if (status === 'free' && state.previewTableId !== table.id) {
          state.previewTableId = table.id;
          renderTablePassport();
        }
      });

      g.addEventListener('mouseleave', () => {
        if (state.previewTableId) {
          state.previewTableId = null;
          renderTablePassport();
        }
      });

      g.addEventListener('click', () => handleTableInteraction(table));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTableInteraction(table);
        }
      });

      layer.appendChild(g);
    });
  }

  function renderQuickStrip() {
    const strip = document.getElementById('fp-quick-strip');
    if (!strip) return;
    strip.innerHTML = DATA.tables
      .map((table) => {
        const status = getTableStatus(table, state.floorTime, state.partyGroup);
        const isSelected = state.selectedTableId === table.id && status === 'free';
        const sub = status === 'booked' ? 'зайнято' : `до ${table.maxCapacity} ос.`;
        return `<button
          type="button"
          class="fp-quick-btn ${isSelected ? 'is-selected' : ''} ${status === 'booked' ? 'is-booked' : ''} ${status === 'too-small' ? 'is-too-small' : ''}"
          data-quick-table="${escapeHtml(table.id)}"
          aria-pressed="${isSelected}"
          aria-disabled="${status === 'booked'}"
        >
          <span>${escapeHtml(table.id)}</span>
          <small>${escapeHtml(sub)}</small>
        </button>`;
      })
      .join('');
  }

  function handleTableInteraction(table) {
    const status = getTableStatus(table, state.floorTime, state.partyGroup);
    if (status === 'booked') {
      showBookedFeedback(table);
      return;
    }
    if (status === 'too-small') {
      showCapacityFeedback(table);
      return;
    }

    hideFloorplanBanner();
    state.selectedTableId = table.id;
    state.previewTableId = null;
    state.fulfillment = 'table';

    renderFloorplanSvg();
    renderQuickStrip();
    renderTablePassport();
    renderDrawer();
    renderScenarioSummary();
  }

  function renderTablePassport() {
    const activeId = state.previewTableId || state.selectedTableId;
    const table = getTableById(activeId) || findBestFreeTable(state.floorTime, state.partyGroup, 'all') || DATA.tables[0];
    if (!table) return;

    const isPreview = Boolean(state.previewTableId && state.previewTableId !== state.selectedTableId);

    const kickerEl = document.getElementById('passport-kicker');
    const codeEl = document.getElementById('passport-code');
    const nameEl = document.getElementById('passport-name');
    const statusEl = document.getElementById('passport-status');
    const imgEl = document.getElementById('passport-img');
    const zoneEl = document.getElementById('passport-zone');
    const capEl = document.getElementById('passport-capacity');
    const descEl = document.getElementById('passport-desc');
    const featEl = document.getElementById('passport-features');
    const termsEl = document.getElementById('passport-terms');
    const bookBtn = document.getElementById('passport-book-btn');

    if (kickerEl) {
      kickerEl.textContent = isPreview ? 'ПОПЕРЕДНІЙ ПЕРЕГЛЯД СТОЛУ' : 'ПАСПОРТ ОБРАНОГО СТОЛУ';
    }
    if (codeEl) codeEl.textContent = table.id;
    if (nameEl) nameEl.textContent = table.name;
    if (statusEl) statusEl.textContent = `Вільний на ${state.floorTime}`;
    if (imgEl) {
      const resolvedSrc = resolveAsset(table.image);
      if (imgEl.getAttribute('src') !== resolvedSrc) {
        imgEl.setAttribute('src', resolvedSrc);
      }
      imgEl.setAttribute('alt', `Стіл ${table.id} — ${table.name} у просторі KORA`);
    }
    if (zoneEl) zoneEl.textContent = table.zoneLabel;
    if (capEl) capEl.textContent = table.capacityLabel;
    if (descEl) descEl.textContent = table.atmosphere;
    if (featEl) {
      featEl.innerHTML = table.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('');
    }
    if (termsEl) termsEl.textContent = table.terms;
    if (bookBtn) {
      bookBtn.textContent = `Забронювати стіл ${table.id} на ${state.floorTime} →`;
      bookBtn.setAttribute('data-book-table-id', table.id);
    }
  }

  function renderFloorplanAll() {
    renderFloorplanControls();
    renderFloorplanSvg();
    renderQuickStrip();
    renderTablePassport();
    if (state.activeOverlay === 'fp-zoom') {
      renderZoomModal();
    }
  }

  function applyZoomStageScale() {
    const stage = document.getElementById('fp-zoom-stage');
    if (stage) {
      if (state.fpZoomScale <= 1.01) {
        stage.style.width = '100%';
        stage.style.minWidth = '0px';
      } else {
        stage.style.width = `${Math.round(state.fpZoomScale * 100)}%`;
        stage.style.minWidth = `${Math.round(540 * state.fpZoomScale)}px`;
      }
    }
    document.querySelectorAll('[data-zoom-scale]').forEach((btn) => {
      const sc = Number(btn.getAttribute('data-zoom-scale'));
      const active = Math.abs(sc - state.fpZoomScale) < 0.01;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderZoomModal() {
    const srcSvg = document.getElementById('floorplan-svg');
    const stage = document.getElementById('fp-zoom-stage');
    const statusEl = document.getElementById('fp-zoom-status');
    const applyBtn = document.getElementById('fp-zoom-apply-btn');
    if (!srcSvg || !stage) return;

    const cloned = srcSvg.cloneNode(true);
    cloned.removeAttribute('id');
    cloned.querySelectorAll('[id]').forEach((el) => {
      const origId = el.getAttribute('id');
      if (origId === 'fp-tables-layer') {
        el.removeAttribute('id');
      } else {
        el.setAttribute('id', `${origId}-zoom`);
      }
    });
    // Оновлюємо посилання url(#...) у клонованому SVG
    cloned.querySelectorAll('[fill^="url(#"]').forEach((el) => {
      const f = el.getAttribute('fill');
      el.setAttribute('fill', f.replace(/\)$/, '-zoom)'));
    });

    cloned.querySelectorAll('[data-table-id]').forEach((node) => {
      const tblId = node.getAttribute('data-table-id');
      const tbl = getTableById(tblId);
      if (!tbl) return;
      node.addEventListener('click', () => {
        const st = getTableStatus(tbl, state.floorTime, state.partyGroup);
        if (st === 'booked') {
          if (statusEl) {
            statusEl.textContent = `Стіл ${tbl.id} («${tbl.name}») вже зайнято на ${state.floorTime}. Оберіть інший стіл.`;
          }
          return;
        }
        if (st === 'too-small') {
          if (statusEl) {
            statusEl.textContent = `Стіл ${tbl.id} розрахований на ${tbl.capacityLabel} — оберіть просторіший стіл.`;
          }
          return;
        }
        handleTableInteraction(tbl);
        renderZoomModal();
      });
    });

    stage.innerHTML = '';
    stage.appendChild(cloned);
    applyZoomStageScale();

    const currentTable = state.selectedTableId ? getTableById(state.selectedTableId) : null;
    if (statusEl) {
      statusEl.textContent = currentTable
        ? `Обрано: ${currentTable.id} · ${currentTable.name} (${currentTable.zoneLabel}) · ${state.floorTime}`
        : 'Торкніться будь-якого вільного столу для вибору';
    }
    if (applyBtn) {
      applyBtn.textContent = currentTable
        ? `Перейти до паспорта столу ${currentTable.id} →`
        : 'Закрити збільшений план';
    }
  }

  /* --------------------------------------------------------------------------
     4. ВАУ-ФІШКА №2: Меню «Піч і Вогонь» та фільтрація
     -------------------------------------------------------------------------- */
  const DIET_LABELS = {
    'wood-oven': 'З дров’яної печі',
    vegetarian: 'Вегетаріанське',
    'lactose-free': 'Без лактози'
  };

  function getFilteredMenuItems() {
    return DATA.menuItems.filter((item) => {
      if (state.menuCategory !== 'all' && item.category !== state.menuCategory) {
        return false;
      }
      for (const diet of state.activeDiets) {
        if (!item.tags.includes(diet)) return false;
      }
      return true;
    });
  }

  function getItemQtyInCart(itemId) {
    return state.cart
      .filter((c) => c.itemId === itemId)
      .reduce((acc, c) => acc + c.qty, 0);
  }

  function renderMenuToolbar() {
    const tabsWrap = document.getElementById('menu-category-tabs');
    const chipsWrap = document.getElementById('menu-diet-chips');
    const resetBtn = document.getElementById('reset-filters-btn');

    if (tabsWrap) {
      tabsWrap.innerHTML = DATA.menuCategories
        .map((cat) => {
          const active = cat.id === state.menuCategory;
          return `<button
            type="button"
            role="tab"
            class="menu-tab-btn ${active ? 'is-active' : ''}"
            data-menu-cat="${escapeHtml(cat.id)}"
            aria-selected="${active}"
          >${escapeHtml(cat.label)}</button>`;
        })
        .join('');
    }

    if (chipsWrap) {
      chipsWrap.innerHTML = DATA.dietaryFilters
        .map((f) => {
          const active = state.activeDiets.has(f.id);
          return `<button
            type="button"
            class="diet-chip-btn ${active ? 'is-active' : ''}"
            data-diet-chip="${escapeHtml(f.id)}"
            aria-pressed="${active}"
          >${escapeHtml(f.label)}</button>`;
        })
        .join('');
    }

    const anyFilterActive = state.activeDiets.size > 0 || state.menuCategory !== 'all';
    if (resetBtn) {
      resetBtn.hidden = !anyFilterActive;
    }
  }

  function renderMenuGrid() {
    const grid = document.getElementById('menu-grid');
    const countEl = document.getElementById('menu-items-count');
    if (!grid) return;

    const items = getFilteredMenuItems();
    if (countEl) {
      countEl.textContent = `Знайдено: ${pluralizeItems(items.length)}`;
    }

    if (!items.length) {
      grid.innerHTML = `
        <div class="menu-empty-state">
          <p>За обраною комбінацією фільтрів позицій не знайдено.</p>
          <button type="button" class="btn btn--secondary" data-empty-reset>Скинути фільтри ×</button>
        </div>
      `;
      return;
    }

    grid.innerHTML = items
      .map((item) => {
        const qtyInCart = getItemQtyInCart(item.id);
        const btnLabel = qtyInCart > 0 ? `У замовленні · ${qtyInCart} (+ ще)` : '+ До замовлення';
        return `
          <article class="menu-card">
            <div class="menu-card__media">
              <img
                src="${escapeHtml(resolveAsset(item.image))}"
                alt="${escapeHtml(item.name)}"
                class="menu-card__img"
                width="600"
                height="448"
                decoding="sync"
              >
              ${item.badge ? `<span class="menu-card__badge">${escapeHtml(item.badge)}</span>` : ''}
              <span class="menu-card__weight">${escapeHtml(item.weight)}</span>
            </div>

            <div class="menu-card__body">
              <span class="menu-card__telemetry">${escapeHtml(item.telemetry)}</span>
              <h3 class="menu-card__title">${escapeHtml(item.name)}</h3>
              <p class="menu-card__desc">${escapeHtml(item.description)}</p>

              <div class="menu-card__tags">
                ${item.tags
                  .map((tag) => `<span class="menu-micro-tag">${escapeHtml(DIET_LABELS[tag] || tag)}</span>`)
                  .join('')}
              </div>

              <div class="menu-card__foot">
                <span class="menu-card__price">${formatPrice(item.price)}</span>
                <button
                  type="button"
                  class="add-order-btn ${qtyInCart > 0 ? 'in-cart' : ''}"
                  data-add-item="${escapeHtml(item.id)}"
                >${escapeHtml(btnLabel)}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderMenuAll() {
    renderMenuToolbar();
    renderMenuGrid();
  }

  /* --------------------------------------------------------------------------
     Кошик передзамовлення та висувна шторка (Drawer)
     -------------------------------------------------------------------------- */
  function getCartTotals() {
    let totalQty = 0;
    let totalPrice = 0;
    state.cart.forEach((entry) => {
      const item = getMenuItemById(entry.itemId);
      if (!item) return;
      totalQty += entry.qty;
      totalPrice += item.price * entry.qty;
    });
    return { totalQty, totalPrice };
  }

  function addToCart(itemId, options = { openDrawer: false }) {
    const item = getMenuItemById(itemId);
    if (!item) return;

    const existing = state.cart.find((c) => c.itemId === itemId);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        itemId,
        qty: 1,
        slicing: 'whole'
      });
    }

    renderTelemetryBar();
    renderScheduleTimeline();
    renderMenuGrid();
    renderDrawer();
    renderScenarioSummary();

    if (options.openDrawer) {
      openOverlay('drawer', document.getElementById('open-drawer-btn'));
    } else {
      showToast(`Додано: ${item.name}`);
    }
  }

  function updateCartQty(index, delta) {
    const entry = state.cart[index];
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) {
      state.cart.splice(index, 1);
    }
    renderTelemetryBar();
    renderScheduleTimeline();
    renderMenuGrid();
    renderDrawer();
    renderScenarioSummary();
  }

  function removeCartIndex(index) {
    state.cart.splice(index, 1);
    renderTelemetryBar();
    renderScheduleTimeline();
    renderMenuGrid();
    renderDrawer();
    renderScenarioSummary();
  }

  function setCartSlicing(index, slicingMode) {
    const entry = state.cart[index];
    if (!entry) return;
    entry.slicing = slicingMode;
    renderDrawer();
    renderScenarioSummary();
  }

  function renderHeaderCartStatus() {
    const { totalQty, totalPrice } = getCartTotals();
    const labelEl = document.getElementById('drawer-trigger-label');
    const dotEl = document.getElementById('drawer-trigger-dot');
    const btnEl = document.getElementById('open-drawer-btn');
    const mobileCount = document.getElementById('mobile-drawer-count');

    if (labelEl) {
      if (totalQty === 0) {
        labelEl.innerHTML = '<span class="dt-full">Передзамовлення</span><span class="dt-short">Кошик</span> · 0';
      } else {
        labelEl.innerHTML = `<span class="dt-full">Передзамовлення · </span><span class="dt-short">Зам. · </span>${totalQty} · ${escapeHtml(formatPrice(totalPrice))}`;
      }
    }
    if (dotEl) dotEl.hidden = totalQty === 0;
    if (btnEl) btnEl.classList.toggle('has-items', totalQty > 0);
    if (mobileCount) mobileCount.textContent = String(totalQty);
    syncHeaderOffset();
  }

  function renderDrawer() {
    renderHeaderCartStatus();

    const listEl = document.getElementById('drawer-items-list');
    const totalEl = document.getElementById('drawer-total-price');
    const syncNote = document.getElementById('drawer-table-sync-note');
    const transferBtn = document.getElementById('drawer-transfer-btn');

    document.querySelectorAll('[data-fulfillment-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-fulfillment-btn') === state.fulfillment;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (syncNote) {
      if (state.fulfillment === 'takeaway') {
        syncNote.textContent = 'Спакуємо в дихаючий льон і крафт без черги за 20 хв (вул. Межигірська, 24).';
      } else if (state.selectedTableId) {
        const tbl = getTableById(state.selectedTableId);
        syncNote.textContent = tbl
          ? `Прив’язано до столу ${tbl.id} · ${tbl.name} (слот ${state.floorTime})`
          : 'Подамо гарячим точно до часу вашої посадки.';
      } else {
        syncNote.textContent = 'Стіл буде підібрано автоматично або оберіть його на плані зали.';
      }
    }

    const { totalQty, totalPrice } = getCartTotals();
    if (totalEl) totalEl.textContent = formatPrice(totalPrice);
    if (transferBtn) {
      transferBtn.textContent =
        state.fulfillment === 'takeaway'
          ? 'Перенести замовлення з собою у форму →'
          : 'Перенести у форму бронювання →';
    }

    if (!listEl) return;

    if (totalQty === 0) {
      listEl.innerHTML = `
        <div class="drawer-empty">
          <p><strong>У передзамовленні поки що порожньо.</strong></p>
          <p>Оберіть ремісничий хліб на заквасці або страви з відкритого вогню — ми підготуємо їх гарячими до вашого візиту.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.cart
      .map((entry, idx) => {
        const item = getMenuItemById(entry.itemId);
        if (!item) return '';
        const lineTotal = item.price * entry.qty;

        const slicingHtml = item.isBreadLoaf
          ? `
            <div class="slicing-box">
              <span class="slicing-box__label">Подача ремісничого хліба:</span>
              <div class="slicing-options" role="group" aria-label="Нарізка хліба">
                <button
                  type="button"
                  class="slicing-btn ${entry.slicing === 'whole' ? 'is-active' : ''}"
                  data-slice-idx="${idx}"
                  data-slice-mode="whole"
                  aria-pressed="${entry.slicing === 'whole'}"
                >Ціла хлібина зі скоринкою</button>
                <button
                  type="button"
                  class="slicing-btn ${entry.slicing === 'sliced' ? 'is-active' : ''}"
                  data-slice-idx="${idx}"
                  data-slice-mode="sliced"
                  aria-pressed="${entry.slicing === 'sliced'}"
                >Нарізати скибками в крафт-папір</button>
              </div>
            </div>
          `
          : '';

        return `
          <div class="drawer-item">
            <div class="drawer-item__top">
              <div>
                <h3 class="drawer-item__name">${escapeHtml(item.name)}</h3>
                <span class="mono-tag">${escapeHtml(item.weight)} · ${formatPrice(item.price)}</span>
              </div>
              <button type="button" class="drawer-item__remove" data-remove-idx="${idx}" aria-label="Видалити ${escapeHtml(item.name)}">
                Видалити
              </button>
            </div>

            ${slicingHtml}

            <div class="drawer-item__controls">
              <div class="qty-stepper" aria-label="Кількість">
                <button type="button" class="qty-btn" data-qty-idx="${idx}" data-qty-delta="-1" aria-label="Зменшити кількість">−</button>
                <span class="qty-value">${entry.qty}</span>
                <button type="button" class="qty-btn" data-qty-idx="${idx}" data-qty-delta="1" aria-label="Збільшити кількість">+</button>
              </div>
              <span class="drawer-item__subtotal">${formatPrice(lineTotal)}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* --------------------------------------------------------------------------
     5. Графік виймання з печі (#bakery-schedule), Ремесло (#craft) та FAQ (#faq)
     -------------------------------------------------------------------------- */
  function renderScheduleTimeline() {
    const wrap = document.getElementById('schedule-timeline');
    if (!wrap) return;

    wrap.innerHTML = DATA.bakeryBatches
      .map((batch) => {
        const isLive = batch.status === 'live';
        const leftCount = getRemainingBatchCount(batch);
        const stockText = batch.linkedItemId
          ? `Залишилось: ${leftCount} ${batch.stockUnit}`
          : `Доступно: ${batch.stockCount} ${batch.stockUnit}`;

        return `
          <article class="batch-card ${isLive ? 'batch-card--live' : ''}">
            <div class="batch-card__head">
              <span class="batch-card__time">${escapeHtml(batch.time)}</span>
              <span class="batch-card__temp">${escapeHtml(batch.temp)}</span>
            </div>
            <span class="batch-card__status">${escapeHtml(batch.statusLabel)}</span>
            <h3 class="batch-card__title">${escapeHtml(batch.title)}</h3>
            <p class="batch-card__desc">${escapeHtml(batch.description)}</p>
            <span class="batch-card__stock">${escapeHtml(stockText)}</span>
            <button
              type="button"
              class="batch-action-btn"
              data-batch-id="${escapeHtml(batch.id)}"
            >${escapeHtml(batch.ctaLabel)}</button>
          </article>
        `;
      })
      .join('');
  }

  function renderCraftChapters() {
    const wrap = document.getElementById('craft-chapters');
    if (!wrap) return;
    wrap.innerHTML = DATA.craftChapters
      .map(
        (ch) => `
        <article class="craft-chapter">
          <div class="craft-chapter__top">
            <span class="craft-chapter__num">${escapeHtml(ch.num)}</span>
            <span class="craft-chapter__telemetry">${escapeHtml(ch.telemetry)}</span>
          </div>
          <h3 class="craft-chapter__title">${escapeHtml(ch.title)}</h3>
          <p class="craft-chapter__text">${escapeHtml(ch.text)}</p>
        </article>
      `
      )
      .join('');
  }

  function renderFaq() {
    const wrap = document.getElementById('faq-accordion');
    if (!wrap) return;
    wrap.innerHTML = DATA.faqs
      .map((faq, idx) => {
        const open = idx === 0;
        const panelId = `faq-panel-${idx}`;
        const btnId = `faq-btn-${idx}`;
        return `
          <div class="faq-item ${open ? 'is-open' : ''}">
            <button
              type="button"
              class="faq-trigger"
              id="${btnId}"
              aria-expanded="${open}"
              aria-controls="${panelId}"
              data-faq-toggle="${idx}"
            >
              <span>${escapeHtml(faq.q)}</span>
              <span class="faq-icon" aria-hidden="true">+</span>
            </button>
            <div class="faq-panel" id="${panelId}" role="region" aria-labelledby="${btnId}" ${open ? '' : 'hidden'}>
              ${escapeHtml(faq.a)}
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* --------------------------------------------------------------------------
     6. Розумна форма бронювання / замовлення (#booking) та Український календар
     -------------------------------------------------------------------------- */
  const UK_MONTHS_GEN = [
    'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
    'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
  ];
  const UK_WEEKDAYS_FULL = [
    'неділя', 'понеділок', 'вівторок', 'середа', 'четвер', 'п’ятниця', 'субота'
  ];
  const UK_WEEKDAYS_SHORT = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

  function populateUkrainianDates() {
    const select = document.getElementById('visit-date');
    const pillsWrap = document.getElementById('quick-date-pills');
    if (!select) return;

    const base = new Date();
    base.setHours(12, 0, 0, 0);

    const options = [];
    let saturdayIso = null;

    for (let i = 0; i < 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const iso = `${yyyy}-${mm}-${dd}`;

      const dayNum = d.getDate();
      const monthName = UK_MONTHS_GEN[d.getMonth()];
      const wdShort = UK_WEEKDAYS_SHORT[d.getDay()];
      const wdFull = UK_WEEKDAYS_FULL[d.getDay()];

      let label;
      if (i === 0) {
        label = `Сьогодні, ${dayNum} ${monthName} (${wdShort})`;
      } else if (i === 1) {
        label = `Завтра, ${dayNum} ${monthName} (${wdShort})`;
      } else {
        label = `${dayNum} ${monthName} ${yyyy}, ${wdFull}`;
      }

      if (d.getDay() === 6 && !saturdayIso) {
        saturdayIso = iso;
      }

      options.push({ iso, label, idx: i });
    }

    select.innerHTML = options
      .map(
        (o, idx) =>
          `<option value="${o.iso}" ${idx === 0 ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
      )
      .join('');

    if (pillsWrap) {
      const quickItems = [
        { label: 'Сьогодні', iso: options[0].iso },
        { label: 'Завтра', iso: options[1].iso }
      ];
      if (saturdayIso && saturdayIso !== options[0].iso && saturdayIso !== options[1].iso) {
        quickItems.push({ label: 'Субота', iso: saturdayIso });
      }
      pillsWrap.innerHTML = quickItems
        .map(
          (q, idx) =>
            `<button type="button" class="quick-date-btn ${idx === 0 ? 'is-active' : ''}" data-quick-date="${q.iso}">
              ${escapeHtml(q.label)}
            </button>`
        )
        .join('');
    }
  }

  function syncQuickDateHighlight() {
    const select = document.getElementById('visit-date');
    if (!select) return;
    const val = select.value;
    document.querySelectorAll('[data-quick-date]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-quick-date') === val);
    });
  }

  function populateBookingTimes() {
    const select = document.getElementById('visit-time');
    if (!select) return;
    select.innerHTML = DATA.bookingTimeOptions
      .map(
        (opt) =>
          `<option value="${escapeHtml(opt.value)}" ${opt.value === state.floorTime ? 'selected' : ''}>
            ${escapeHtml(opt.label)}
          </option>`
      )
      .join('');
  }

  function syncBookingTimeSelect(timeVal) {
    const select = document.getElementById('visit-time');
    if (!select) return;
    const exists = DATA.bookingTimeOptions.some((o) => o.value === timeVal);
    if (exists) select.value = timeVal;
  }

  function syncBookingGuestsSelect(guestsNum) {
    const select = document.getElementById('visit-guests');
    if (!select) return;
    select.value = String(guestsNum);
  }

  function renderScenarioSummary() {
    const bodyEl = document.getElementById('scenario-summary-body');
    const clearBtn = document.getElementById('clear-scenario-btn');
    const submitBtn = document.getElementById('booking-submit-btn');
    if (!bodyEl) return;

    const { totalQty, totalPrice } = getCartTotals();
    const table = state.selectedTableId ? getTableById(state.selectedTableId) : null;
    const guestsSelect = document.getElementById('visit-guests');
    const timeSelect = document.getElementById('visit-time');
    const guestsCount = guestsSelect ? Number(guestsSelect.value || 2) : state.partyGroup;
    const chosenTime = timeSelect && timeSelect.value ? timeSelect.value : state.floorTime;

    const hasAnything = Boolean(table) || totalQty > 0;
    if (clearBtn) clearBtn.hidden = !hasAnything;

    let formatLabel = 'Бронювання столу в залі';
    if (state.fulfillment === 'takeaway' && totalQty > 0) {
      formatLabel = 'Самовивіз із пекарні без черги (через 20 хв)';
    } else if (totalQty > 0) {
      formatLabel = 'Бронювання столу + гаряче передзамовлення';
    }

    const tableInfoHtml =
      state.fulfillment === 'takeaway' && totalQty > 0
        ? `<div class="scenario-row">
             <span>Формат видачі:</span>
             <strong>Стійка пекарні (вул. Межигірська, 24)</strong>
           </div>`
        : table
        ? `<div class="scenario-row">
             <span>Обраний стіл:</span>
             <strong>${escapeHtml(table.id)} · ${escapeHtml(table.name)} (${escapeHtml(table.zoneLabel)})</strong>
           </div>`
        : `<div class="scenario-row">
             <span>Посадка:</span>
             <strong>Найкращий вільний стіл (або <a href="#floorplan">оберіть на плані ↑</a>)</strong>
           </div>`;

    const timeGuestsHtml =
      state.fulfillment === 'takeaway' && totalQty > 0
        ? `<div class="scenario-row">
             <span>Орієнтовний час видачі:</span>
             <strong>${escapeHtml(chosenTime)} (готовність від 20 хв)</strong>
           </div>`
        : `<div class="scenario-row">
             <span>Час та гості:</span>
             <strong>${escapeHtml(chosenTime)} · ${escapeHtml(pluralizeGuests(guestsCount))}</strong>
           </div>`;

    let cartHtml = '';
    if (totalQty > 0) {
      const rows = state.cart
        .map((entry) => {
          const item = getMenuItemById(entry.itemId);
          if (!item) return '';
          const sliceNote = item.isBreadLoaf
            ? entry.slicing === 'sliced'
              ? ' (нарізати скибками)'
              : ' (ціла хлібина)'
            : '';
          return `<li>
            <span>${escapeHtml(item.name)}${escapeHtml(sliceNote)} × ${entry.qty}</span>
            <strong>${formatPrice(item.price * entry.qty)}</strong>
          </li>`;
        })
        .join('');

      cartHtml = `
        <ul class="scenario-preorder-list">
          ${rows}
          <li class="scenario-total-line">
            <span>Разом за передзамовленням</span>
            <span>${formatPrice(totalPrice)}</span>
          </li>
        </ul>
      `;
    }

    bodyEl.innerHTML = `
      <div class="scenario-row">
        <span>Сценарій:</span>
        <strong>${escapeHtml(formatLabel)}</strong>
      </div>
      ${tableInfoHtml}
      ${timeGuestsHtml}
      ${cartHtml}
    `;

    if (submitBtn) {
      if (state.fulfillment === 'takeaway' && totalQty > 0) {
        submitBtn.textContent = `Оформити передзамовлення (${formatPrice(totalPrice)})`;
      } else if (totalQty > 0) {
        submitBtn.textContent = `Підтвердити стіл і передзамовлення (${formatPrice(totalPrice)})`;
      } else if (table) {
        submitBtn.textContent = `Забронювати стіл ${table.id} на ${chosenTime}`;
      } else {
        submitBtn.textContent = 'Підтвердити бронювання столу';
      }
    }
  }

  /* Українська валідація полів форми */
  function validateUkrainianPhone(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) {
      return { valid: false, message: 'Вкажіть контактний номер телефону.' };
    }
    const cleaned = trimmed.replace(/[\s\-()]/g, '');
    // Український формат: +380XXXXXXXXX (12 цифр), 380XXXXXXXXX або 0XXXXXXXXX (10 цифр)
    const isValidUk = /^(?:\+?380[1-9]\d{8}|0[1-9]\d{8})$/.test(cleaned);
    if (!isValidUk) {
      return {
        valid: false,
        message: 'Введіть коректний український номер: +380 XX XXX XX XX або 0XX XXX XX XX (10 цифр).'
      };
    }
    return { valid: true, normalized: cleaned };
  }

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (input) {
      input.classList.toggle('is-invalid', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (err) {
      err.textContent = message || '';
    }
  }

  function validateBookingForm() {
    let ok = true;
    let firstInvalid = null;

    const nameEl = document.getElementById('guest-name');
    const phoneEl = document.getElementById('guest-phone');
    const dateEl = document.getElementById('visit-date');
    const timeEl = document.getElementById('visit-time');
    const guestsEl = document.getElementById('visit-guests');

    const nameVal = nameEl ? nameEl.value.trim() : '';
    if (!nameVal) {
      setFieldError('guest-name', 'error-guest-name', 'Будь ласка, введіть ваше ім’я.');
      ok = false;
      firstInvalid = firstInvalid || nameEl;
    } else if (nameVal.length < 2 || !/[А-ЯҐЄІЇа-яґєіїA-Za-z]/.test(nameVal)) {
      setFieldError('guest-name', 'error-guest-name', 'Ім’я має містити щонайменше 2 літери.');
      ok = false;
      firstInvalid = firstInvalid || nameEl;
    } else {
      setFieldError('guest-name', 'error-guest-name', '');
    }

    const phoneCheck = validateUkrainianPhone(phoneEl ? phoneEl.value : '');
    if (!phoneCheck.valid) {
      setFieldError('guest-phone', 'error-guest-phone', phoneCheck.message);
      ok = false;
      firstInvalid = firstInvalid || phoneEl;
    } else {
      setFieldError('guest-phone', 'error-guest-phone', '');
    }

    if (!dateEl || !dateEl.value) {
      setFieldError('visit-date', 'error-visit-date', 'Оберіть дату візиту.');
      ok = false;
      firstInvalid = firstInvalid || dateEl;
    } else {
      setFieldError('visit-date', 'error-visit-date', '');
    }

    if (!timeEl || !timeEl.value) {
      setFieldError('visit-time', 'error-visit-time', 'Оберіть бажаний час.');
      ok = false;
      firstInvalid = firstInvalid || timeEl;
    } else {
      setFieldError('visit-time', 'error-visit-time', '');
    }

    if (!guestsEl || !guestsEl.value) {
      setFieldError('visit-guests', 'error-visit-guests', 'Оберіть кількість гостей.');
      ok = false;
      firstInvalid = firstInvalid || guestsEl;
    } else {
      setFieldError('visit-guests', 'error-visit-guests', '');
    }

    if (!ok && firstInvalid) {
      firstInvalid.focus();
    }

    return ok;
  }

  function handleBookingSubmit(e) {
    e.preventDefault();
    if (!validateBookingForm()) return;

    const nameVal = document.getElementById('guest-name').value.trim();
    const phoneVal = document.getElementById('guest-phone').value.trim();
    const dateSelect = document.getElementById('visit-date');
    const dateLabel = dateSelect.options[dateSelect.selectedIndex]?.textContent || dateSelect.value;
    const timeVal = document.getElementById('visit-time').value;
    const guestsVal = Number(document.getElementById('visit-guests').value || 2);
    const notesVal = document.getElementById('visit-notes').value.trim();

    const { totalQty, totalPrice } = getCartTotals();
    const table = state.selectedTableId ? getTableById(state.selectedTableId) : null;
    const reserveCode = `KR-${Math.floor(1000 + Math.random() * 9000)}`;

    const seatingText =
      state.fulfillment === 'takeaway' && totalQty > 0
        ? 'Самовивіз із пекарні без черги (через 20 хв)'
        : table
        ? `${table.id} · ${table.name} (${table.zoneLabel})`
        : 'Автоматичний підбір вільного столу';

    const itemsSummaryHtml =
      totalQty > 0
        ? `
          <div class="ticket-row">
            <span>Передзамовлення (${totalQty}):</span>
            <strong>${formatPrice(totalPrice)}</strong>
          </div>
          <div class="ticket-row">
            <span>Склад замовлення:</span>
            <strong>${state.cart
              .map((entry) => {
                const item = getMenuItemById(entry.itemId);
                if (!item) return '';
                const sl = item.isBreadLoaf
                  ? entry.slicing === 'sliced'
                    ? ', скибками'
                    : ', ціла'
                  : '';
                return `${escapeHtml(item.name)}${sl} ×${entry.qty}`;
              })
              .join('; ')}</strong>
          </div>
        `
        : '';

    const ticketEl = document.getElementById('modal-ticket-body');
    if (ticketEl) {
      ticketEl.innerHTML = `
        <div class="ticket-row">
          <span>Номер картки:</span>
          <strong class="mono-tag">${escapeHtml(reserveCode)}</strong>
        </div>
        <div class="ticket-row">
          <span>Гість та контакт:</span>
          <strong>${escapeHtml(nameVal)} · ${escapeHtml(phoneVal)}</strong>
        </div>
        <div class="ticket-row">
          <span>Дата й час:</span>
          <strong>${escapeHtml(dateLabel)} о ${escapeHtml(timeVal)}</strong>
        </div>
        <div class="ticket-row">
          <span>Стіл / формат:</span>
          <strong>${escapeHtml(seatingText)}</strong>
        </div>
        ${
          state.fulfillment === 'takeaway' && totalQty > 0
            ? ''
            : `<div class="ticket-row">
                 <span>Кількість гостей:</span>
                 <strong>${escapeHtml(pluralizeGuests(guestsVal))}</strong>
               </div>`
        }
        ${itemsSummaryHtml}
        ${
          notesVal
            ? `<div class="ticket-row">
                 <span>Побажання:</span>
                 <strong>${escapeHtml(notesVal)}</strong>
               </div>`
            : ''
        }
      `;
    }

    openOverlay('modal', document.getElementById('booking-submit-btn'));
  }

  /* --------------------------------------------------------------------------
     Керування мобільним меню, шторкою передзамовлення та модальним вікном
     -------------------------------------------------------------------------- */
  const OVERLAY_MAP = {
    'mobile-menu': {
      panelId: 'mobile-menu',
      backdropId: 'mobile-menu-backdrop',
      focusId: 'close-mobile-menu-btn'
    },
    drawer: {
      panelId: 'preorder-drawer',
      backdropId: 'drawer-backdrop',
      focusId: 'close-drawer-btn'
    },
    'fp-zoom': {
      panelId: 'fp-zoom-modal',
      backdropId: 'fp-zoom-backdrop',
      focusId: 'close-fp-zoom-btn'
    },
    modal: {
      panelId: 'booking-modal',
      backdropId: 'modal-backdrop',
      focusId: 'close-modal-btn'
    }
  };

  function closeAllOverlays(options = { restoreFocus: true }) {
    Object.entries(OVERLAY_MAP).forEach(([key, cfg]) => {
      const panel = document.getElementById(cfg.panelId);
      const backdrop = document.getElementById(cfg.backdropId);
      if (panel) panel.hidden = true;
      if (backdrop) backdrop.hidden = true;
      if (key === 'mobile-menu') {
        const btn = document.getElementById('mobile-menu-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
      if (key === 'drawer') {
        const btn = document.getElementById('open-drawer-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });

    document.body.classList.remove('is-scroll-locked');
    const prevTrigger = state.lastTrigger;
    state.activeOverlay = null;
    state.lastTrigger = null;

    if (options.restoreFocus && prevTrigger && typeof prevTrigger.focus === 'function') {
      prevTrigger.focus({ preventScroll: true });
    }
  }

  function openOverlay(name, triggerEl) {
    const cfg = OVERLAY_MAP[name];
    if (!cfg) return;

    // Закриваємо будь-який попередній оверлей без стрибка фокусу
    closeAllOverlays({ restoreFocus: false });

    state.activeOverlay = name;
    state.lastTrigger = triggerEl || document.activeElement;

    const panel = document.getElementById(cfg.panelId);
    const backdrop = document.getElementById(cfg.backdropId);
    if (backdrop) backdrop.hidden = false;
    if (panel) panel.hidden = false;

    if (name === 'mobile-menu') {
      const btn = document.getElementById('mobile-menu-btn');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    }
    if (name === 'drawer') {
      const btn = document.getElementById('open-drawer-btn');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    }

    document.body.classList.add('is-scroll-locked');

    const focusTarget = document.getElementById(cfg.focusId);
    if (focusTarget) {
      requestAnimationFrame(() => focusTarget.focus({ preventScroll: true }));
    }
  }

  /* --------------------------------------------------------------------------
     Глобальні слухачі подій
     -------------------------------------------------------------------------- */
  function bindEvents() {
    window.addEventListener('resize', syncHeaderOffset);

    // Тумблер атмосфери Hero
    document.querySelectorAll('[data-mode-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode-btn');
        setHeroMode(mode, { syncSections: true });
      });
    });

    // Керування оверлеями
    const openDrawerBtn = document.getElementById('open-drawer-btn');
    if (openDrawerBtn) {
      openDrawerBtn.addEventListener('click', () => openOverlay('drawer', openDrawerBtn));
    }

    const mobileOpenDrawerBtn = document.getElementById('mobile-open-drawer-btn');
    if (mobileOpenDrawerBtn) {
      mobileOpenDrawerBtn.addEventListener('click', () =>
        openOverlay('drawer', document.getElementById('open-drawer-btn'))
      );
    }

    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => openOverlay('mobile-menu', mobileMenuBtn));
    }

    ['close-mobile-menu-btn', 'close-drawer-btn', 'close-fp-zoom-btn', 'close-modal-btn', 'modal-done-btn'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => closeAllOverlays({ restoreFocus: true }));
    });

    ['mobile-menu-backdrop', 'drawer-backdrop', 'fp-zoom-backdrop', 'modal-backdrop'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => closeAllOverlays({ restoreFocus: true }));
    });

    // Закриття кліком на вільне поле навколо картки модального вікна
    ['booking-modal', 'fp-zoom-modal'].forEach((wrapId) => {
      const modalWrap = document.getElementById(wrapId);
      if (modalWrap) {
        modalWrap.addEventListener('click', (e) => {
          if (e.target === modalWrap) closeAllOverlays({ restoreFocus: true });
        });
      }
    });

    // Мобільна навігація: закриття при виборі пункту
    document.querySelectorAll('[data-mobile-nav]').forEach((link) => {
      link.addEventListener('click', () => {
        closeAllOverlays({ restoreFocus: false });
      });
    });

    // Клавіша Escape для всіх модальних вікон, шторки та меню
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.activeOverlay) {
        e.preventDefault();
        closeAllOverlays({ restoreFocus: true });
      }
    });

    // Делегування кліків на сторінці
    document.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      // План зали: сценарій часу
      const timeBtn = target.closest('[data-fp-time]');
      if (timeBtn) {
        state.floorTime = timeBtn.getAttribute('data-fp-time');
        hideFloorplanBanner();
        ensureValidSelectedTable();
        syncBookingTimeSelect(state.floorTime);
        renderFloorplanAll();
        renderDrawer();
        renderScenarioSummary();
        return;
      }

      // План зали: кількість гостей
      const partyBtn = target.closest('[data-fp-party]');
      if (partyBtn) {
        state.partyGroup = Number(partyBtn.getAttribute('data-fp-party'));
        hideFloorplanBanner();
        ensureValidSelectedTable();
        syncBookingGuestsSelect(state.partyGroup);
        renderFloorplanAll();
        renderScenarioSummary();
        return;
      }

      // План зали: підсвітка зони
      const zoneBtn = target.closest('[data-fp-zone]');
      if (zoneBtn) {
        state.zoneFilter = zoneBtn.getAttribute('data-fp-zone');
        renderFloorplanControls();
        renderFloorplanSvg();
        return;
      }

      // Швидка стрічка столів під планом
      const quickTableBtn = target.closest('[data-quick-table]');
      if (quickTableBtn) {
        const tbl = getTableById(quickTableBtn.getAttribute('data-quick-table'));
        if (tbl) handleTableInteraction(tbl);
        return;
      }

      // Підказки з банера місткості
      const suggestBtn = target.closest('[data-fp-suggest-table]');
      if (suggestBtn) {
        const tbl = getTableById(suggestBtn.getAttribute('data-fp-suggest-table'));
        if (tbl) handleTableInteraction(tbl);
        return;
      }

      const adjustPartyBtn = target.closest('[data-fp-adjust-party]');
      if (adjustPartyBtn) {
        state.partyGroup = Number(adjustPartyBtn.getAttribute('data-fp-adjust-party'));
        const tblId = adjustPartyBtn.getAttribute('data-fp-target-table');
        state.selectedTableId = tblId;
        hideFloorplanBanner();
        syncBookingGuestsSelect(state.partyGroup);
        renderFloorplanAll();
        renderDrawer();
        renderScenarioSummary();
        return;
      }

      // Відкриття модального вікна масштабування плану зали
      const zoomBtn = target.closest('#fp-zoom-toggle');
      if (zoomBtn) {
        renderZoomModal();
        openOverlay('fp-zoom', zoomBtn);
        return;
      }

      // Перемикання масштабу у модальному вікні плану
      const scaleBtn = target.closest('[data-zoom-scale]');
      if (scaleBtn) {
        state.fpZoomScale = Number(scaleBtn.getAttribute('data-zoom-scale')) || 1.45;
        applyZoomStageScale();
        return;
      }

      // Кнопка підтвердження у модальному вікні плану
      if (target.closest('#fp-zoom-apply-btn')) {
        closeAllOverlays({ restoreFocus: false });
        const passportEl = document.getElementById('table-passport');
        if (passportEl) passportEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      // Паспорт столу -> Перенесення у форму бронювання
      const passportBookBtn = target.closest('#passport-book-btn');
      if (passportBookBtn) {
        const tblId = passportBookBtn.getAttribute('data-book-table-id');
        if (tblId) state.selectedTableId = tblId;
        state.fulfillment = 'table';
        syncBookingTimeSelect(state.floorTime);
        syncBookingGuestsSelect(state.partyGroup);
        renderFloorplanAll();
        renderDrawer();
        renderScenarioSummary();
        const bookingSection = document.getElementById('booking');
        if (bookingSection) bookingSection.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      // Меню: вкладка категорії
      const catBtn = target.closest('[data-menu-cat]');
      if (catBtn) {
        state.menuCategory = catBtn.getAttribute('data-menu-cat');
        renderMenuAll();
        return;
      }

      // Меню: чіпи дієтичних фільтрів
      const dietBtn = target.closest('[data-diet-chip]');
      if (dietBtn) {
        const id = dietBtn.getAttribute('data-diet-chip');
        if (state.activeDiets.has(id)) {
          state.activeDiets.delete(id);
        } else {
          state.activeDiets.add(id);
        }
        renderMenuAll();
        return;
      }

      // Меню: скидання фільтрів
      if (target.closest('#reset-filters-btn') || target.closest('[data-empty-reset]')) {
        state.activeDiets.clear();
        state.menuCategory = 'all';
        renderMenuAll();
        return;
      }

      // Меню: додавання позиції до передзамовлення
      const addBtn = target.closest('[data-add-item]');
      if (addBtn) {
        const itemId = addBtn.getAttribute('data-add-item');
        addToCart(itemId, { openDrawer: false });
        return;
      }

      // Графік печі: швидка дія з партії
      const batchBtn = target.closest('[data-batch-id]');
      if (batchBtn) {
        const batchId = batchBtn.getAttribute('data-batch-id');
        const batch = DATA.bakeryBatches.find((b) => b.id === batchId);
        if (!batch) return;
        if (batch.linkedItemId) {
          addToCart(batch.linkedItemId, { openDrawer: true });
        } else {
          // Партія 18:00 — перехід до вибору вечірнього столу біля вогню
          state.floorTime = '19:30';
          ensureValidSelectedTable();
          syncBookingTimeSelect('19:30');
          renderFloorplanAll();
          renderDrawer();
          renderScenarioSummary();
          const fp = document.getElementById('floorplan');
          if (fp) fp.scrollIntoView({ behavior: 'smooth' });
        }
        return;
      }

      // Шторка передзамовлення: спосіб отримання
      const fulfillBtn = target.closest('[data-fulfillment-btn]');
      if (fulfillBtn) {
        state.fulfillment = fulfillBtn.getAttribute('data-fulfillment-btn');
        renderDrawer();
        renderScenarioSummary();
        return;
      }

      // Шторка: кількість (- / +)
      const qtyBtn = target.closest('[data-qty-idx]');
      if (qtyBtn) {
        const idx = Number(qtyBtn.getAttribute('data-qty-idx'));
        const delta = Number(qtyBtn.getAttribute('data-qty-delta'));
        updateCartQty(idx, delta);
        return;
      }

      // Шторка: видалення позиції
      const removeBtn = target.closest('[data-remove-idx]');
      if (removeBtn) {
        const idx = Number(removeBtn.getAttribute('data-remove-idx'));
        removeCartIndex(idx);
        return;
      }

      // Шторка: нарізка хліба
      const sliceBtn = target.closest('[data-slice-idx]');
      if (sliceBtn) {
        const idx = Number(sliceBtn.getAttribute('data-slice-idx'));
        const mode = sliceBtn.getAttribute('data-slice-mode');
        setCartSlicing(idx, mode);
        return;
      }

      // Шторка: перенесення до форми бронювання
      if (target.closest('#drawer-transfer-btn')) {
        closeAllOverlays({ restoreFocus: false });
        renderScenarioSummary();
        const bookingSection = document.getElementById('booking');
        if (bookingSection) bookingSection.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      // FAQ акордеон
      const faqBtn = target.closest('[data-faq-toggle]');
      if (faqBtn) {
        const itemEl = faqBtn.closest('.faq-item');
        const panelId = faqBtn.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        const expanded = faqBtn.getAttribute('aria-expanded') === 'true';
        faqBtn.setAttribute('aria-expanded', String(!expanded));
        if (itemEl) itemEl.classList.toggle('is-open', !expanded);
        if (panel) panel.hidden = expanded;
        return;
      }

      // Швидкі кнопки вибору дати у формі
      const quickDateBtn = target.closest('[data-quick-date]');
      if (quickDateBtn) {
        const iso = quickDateBtn.getAttribute('data-quick-date');
        const dateSelect = document.getElementById('visit-date');
        if (dateSelect && iso) {
          dateSelect.value = iso;
          setFieldError('visit-date', 'error-visit-date', '');
          syncQuickDateHighlight();
        }
        return;
      }

      // Очищення сценарію у формі бронювання
      if (target.closest('#clear-scenario-btn')) {
        state.selectedTableId = null;
        state.cart = [];
        state.fulfillment = 'table';
        renderTelemetryBar();
        renderScheduleTimeline();
        renderFloorplanAll();
        renderMenuGrid();
        renderDrawer();
        renderScenarioSummary();
        showToast('Обраний сценарій очищено');
      }
    });

    // Події зміни полів у формі бронювання (жива синхронізація зі схемою)
    const dateSelect = document.getElementById('visit-date');
    if (dateSelect) {
      dateSelect.addEventListener('change', () => {
        setFieldError('visit-date', 'error-visit-date', '');
        syncQuickDateHighlight();
      });
    }

    const timeSelect = document.getElementById('visit-time');
    if (timeSelect) {
      timeSelect.addEventListener('change', () => {
        setFieldError('visit-time', 'error-visit-time', '');
        const opt = DATA.bookingTimeOptions.find((o) => o.value === timeSelect.value);
        if (opt && opt.floorSlot !== state.floorTime) {
          state.floorTime = opt.floorSlot;
          ensureValidSelectedTable();
          renderFloorplanAll();
          renderDrawer();
        }
        renderScenarioSummary();
      });
    }

    const guestsSelect = document.getElementById('visit-guests');
    if (guestsSelect) {
      guestsSelect.addEventListener('change', () => {
        setFieldError('visit-guests', 'error-visit-guests', '');
        const g = Number(guestsSelect.value || 2);
        const mappedGroup = g <= 2 ? 2 : g <= 4 ? 4 : 6;
        if (mappedGroup !== state.partyGroup) {
          state.partyGroup = mappedGroup;
          ensureValidSelectedTable();
          renderFloorplanAll();
          renderDrawer();
        }
        renderScenarioSummary();
      });
    }

    const nameInput = document.getElementById('guest-name');
    if (nameInput) {
      nameInput.addEventListener('input', () => {
        if (nameInput.value.trim().length >= 2) {
          setFieldError('guest-name', 'error-guest-name', '');
        }
      });
    }

    const phoneInput = document.getElementById('guest-phone');
    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        if (validateUkrainianPhone(phoneInput.value).valid) {
          setFieldError('guest-phone', 'error-guest-phone', '');
        }
      });
    }

    const form = document.getElementById('booking-form');
    if (form) {
      form.addEventListener('submit', handleBookingSubmit);
    }
  }

  /* --------------------------------------------------------------------------
     Ініціалізація
     -------------------------------------------------------------------------- */
  function init() {
    populateUkrainianDates();
    populateBookingTimes();
    ensureValidSelectedTable();
    renderTelemetryBar();
    renderFloorplanAll();
    renderMenuAll();
    renderScheduleTimeline();
    renderCraftChapters();
    renderFaq();
    renderDrawer();
    renderScenarioSummary();
    bindEvents();
    syncHeaderOffset();
    // Попереднє завантаження вечірнього кадру в пам’ять для миттєвого перемикання
    const preloadEvening = new Image();
    preloadEvening.src = resolveAsset(DATA.heroModes.evening.image);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
