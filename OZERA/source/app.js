/* ==========================================================================
   OZERA · Thermal & Forest Resort — Interactive Application Controller
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.OZERA_DATA;
  if (!DATA) return;

  function resolveAsset(path) {
    if (window.OZERA_ASSETS && window.OZERA_ASSETS[path]) {
      return window.OZERA_ASSETS[path];
    }
    return path;
  }

  function formatMoney(amount) {
    const rounded = Math.round(amount);
    return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + '\u00A0₴';
  }

  function formatNights(n) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return n + ' ночей';
    if (last === 1) return n + ' ніч';
    if (last >= 2 && last <= 4) return n + ' ночі';
    return n + ' ночей';
  }

  function formatGuests(g) {
    if (g === 1) return '1 гість';
    if (g >= 2 && g <= 4) return g + ' гості';
    return g + ' гостей';
  }

  function toISODate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function addDays(isoStr, days) {
    const parts = isoStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + days);
    return toISODate(dt);
  }

  function diffDays(inIso, outIso) {
    const p1 = inIso.split('-').map(Number);
    const p2 = outIso.split('-').map(Number);
    const d1 = Date.UTC(p1[0], p1[1] - 1, p1[2]);
    const d2 = Date.UTC(p2[0], p2[1] - 1, p2[2]);
    return Math.round((d2 - d1) / 86400000);
  }

  function formatHumanDate(isoStr) {
    const months = [
      'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
      'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
    ];
    const parts = isoStr.split('-').map(Number);
    if (parts.length !== 3) return isoStr;
    return parts[2] + '\u00A0' + months[parts[1] - 1];
  }

  // Initial synchronized application state
  const today = new Date();
  const initialIn = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2);
  const initialOut = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 4);

  const state = {
    heroMode: 'evening',
    checkIn: toISODate(initialIn),
    checkOut: toISODate(initialOut),
    nights: 2,
    guests: 2,
    filterFormat: 'all',
    filterByGuestsActive: false,
    mapVillaId: 'v01',
    spaZoneId: 'infinity',
    calcVillaId: 'v01',
    selectedExperiences: new Set(['chan']),
    daySpaModeInBooking: false,
    channel: 'Telegram',
    modalVillaId: null,
    lastFocusedEl: null
  };

  /* -------------------- 1. MOBILE DRAWER & HEADER -------------------- */
  const burgerBtn = document.getElementById('burger-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');

  function setDrawerOpen(open) {
    if (!burgerBtn || !mobileDrawer) return;
    burgerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    burgerBtn.setAttribute('aria-label', open ? 'Закрити меню навігації' : 'Відкрити меню навігації');
    mobileDrawer.hidden = !open;
  }

  if (burgerBtn && mobileDrawer) {
    burgerBtn.addEventListener('click', function () {
      const isOpen = burgerBtn.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setDrawerOpen(false);
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1140 && !mobileDrawer.hidden) {
        setDrawerOpen(false);
      }
    });
  }

  /* -------------------- 2. HERO ATMOSPHERE SWITCHER -------------------- */
  const heroCapsule = document.getElementById('hero-capsule');
  const heroImgEvening = document.getElementById('hero-img-evening');
  const heroImgMorning = document.getElementById('hero-img-morning');
  const heroCoords = document.getElementById('hero-coords');
  const heroTimeBadge = document.getElementById('hero-time-badge');
  const atmoWater = document.getElementById('atmo-water');
  const atmoAir = document.getElementById('atmo-air');
  const atmoHumidity = document.getElementById('atmo-humidity');
  const atmoRitualTitle = document.getElementById('atmo-ritual-title');
  const atmoRitualText = document.getElementById('atmo-ritual-text');

  function applyHeroMode(modeId) {
    const mode = DATA.heroModes[modeId];
    if (!mode) return;
    state.heroMode = modeId;

    if (heroCapsule) heroCapsule.setAttribute('data-mode', modeId);
    if (heroImgEvening) heroImgEvening.classList.toggle('is-active', modeId === 'evening');
    if (heroImgMorning) heroImgMorning.classList.toggle('is-active', modeId === 'morning');

    if (heroCoords) heroCoords.textContent = mode.coords;
    if (heroTimeBadge) heroTimeBadge.textContent = mode.timeBadge;
    if (atmoWater) atmoWater.textContent = mode.waterTemp;
    if (atmoAir) atmoAir.textContent = mode.airTemp;
    if (atmoHumidity) atmoHumidity.textContent = mode.humidity;
    if (atmoRitualTitle) atmoRitualTitle.textContent = mode.ritualTitle;
    if (atmoRitualText) atmoRitualText.textContent = mode.ritualText;

    document.querySelectorAll('[data-hero-mode]').forEach(function (btn) {
      const active = btn.getAttribute('data-hero-mode') === modeId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  document.querySelectorAll('[data-hero-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyHeroMode(btn.getAttribute('data-hero-mode'));
    });
  });

  /* -------------------- 3. FLOATING GLASS BOOKING BAR -------------------- */
  const hbCheckin = document.getElementById('hb-checkin');
  const hbCheckout = document.getElementById('hb-checkout');
  const hbNightsBadge = document.getElementById('hb-nights-badge');
  const hbGuestsMinus = document.getElementById('hb-guests-minus');
  const hbGuestsPlus = document.getElementById('hb-guests-plus');
  const hbGuestsValue = document.getElementById('hb-guests-value');
  const hbFormat = document.getElementById('hb-format');
  const hbForm = document.getElementById('hero-booking-bar');

  function initHeroBookingBar() {
    const minStr = toISODate(today);
    if (hbCheckin) {
      hbCheckin.min = minStr;
      hbCheckin.value = state.checkIn;
    }
    if (hbCheckout) {
      hbCheckout.min = addDays(state.checkIn, 1);
      hbCheckout.value = state.checkOut;
    }
    syncDatesAndNightsUI();
  }

  function syncDatesAndNightsUI() {
    if (hbCheckin) hbCheckin.value = state.checkIn;
    if (hbCheckout) {
      hbCheckout.min = addDays(state.checkIn, 1);
      hbCheckout.value = state.checkOut;
    }
    if (hbNightsBadge) hbNightsBadge.textContent = formatNights(state.nights);
    if (hbGuestsValue) hbGuestsValue.textContent = formatGuests(state.guests);
    if (hbFormat) hbFormat.value = state.filterFormat;
  }

  if (hbCheckin) {
    hbCheckin.addEventListener('change', function () {
      if (!hbCheckin.value) return;
      state.checkIn = hbCheckin.value;
      let d = diffDays(state.checkIn, state.checkOut);
      if (d < 1) {
        state.checkOut = addDays(state.checkIn, Math.max(1, state.nights));
        d = diffDays(state.checkIn, state.checkOut);
      }
      state.nights = Math.max(1, Math.min(21, d));
      state.checkOut = addDays(state.checkIn, state.nights);
      syncAllPricingViews();
    });
  }

  if (hbCheckout) {
    hbCheckout.addEventListener('change', function () {
      if (!hbCheckout.value) return;
      let d = diffDays(state.checkIn, hbCheckout.value);
      if (d < 1) {
        d = 1;
      }
      state.nights = Math.max(1, Math.min(21, d));
      state.checkOut = addDays(state.checkIn, state.nights);
      syncAllPricingViews();
    });
  }

  if (hbGuestsMinus) {
    hbGuestsMinus.addEventListener('click', function () {
      if (state.guests > 1) {
        state.guests -= 1;
        syncAllPricingViews();
      }
    });
  }

  if (hbGuestsPlus) {
    hbGuestsPlus.addEventListener('click', function () {
      if (state.guests < 6) {
        state.guests += 1;
        syncAllPricingViews();
      }
    });
  }

  if (hbFormat) {
    hbFormat.addEventListener('change', function () {
      state.filterFormat = hbFormat.value;
      state.daySpaModeInBooking = (state.filterFormat === 'day_spa');
      renderVillasSection();
      updateBookingSummaryBanner();
    });
  }

  if (hbForm) {
    hbForm.addEventListener('submit', function (e) {
      e.preventDefault();
      state.filterByGuestsActive = true;
      state.daySpaModeInBooking = (state.filterFormat === 'day_spa');
      syncAllPricingViews();
      const villasSec = document.getElementById('villas');
      if (villasSec) {
        villasSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* -------------------- 4. INTERACTIVE SVG RESORT MAP (#map) -------------------- */
  const mapDetailImg = document.getElementById('map-detail-img');
  const mapDetailStatus = document.getElementById('map-detail-status');
  const mapDetailCode = document.getElementById('map-detail-code');
  const mapDetailTitle = document.getElementById('map-detail-title');
  const mapDetailDesc = document.getElementById('map-detail-desc');
  const mapDetailArea = document.getElementById('map-detail-area');
  const mapDetailGuests = document.getElementById('map-detail-guests');
  const mapDetailWater = document.getElementById('map-detail-water');
  const mapDetailAmenities = document.getElementById('map-detail-amenities');
  const mapDetailNightsLbl = document.getElementById('map-detail-nights-lbl');
  const mapDetailPrice = document.getElementById('map-detail-price');
  const mapChooseBtn = document.getElementById('map-choose-btn');

  function getVillaById(id) {
    return DATA.villas.find(function (v) { return v.id === id; }) || DATA.villas[0];
  }

  function calcVillaStayPrice(villa, nights) {
    const raw = villa.pricePerNight * nights;
    const discount = nights >= 3 ? Math.round(raw * 0.10) : 0;
    return {
      raw: raw,
      discount: discount,
      final: raw - discount
    };
  }

  function renderMapSelection(villaId) {
    const villa = getVillaById(villaId);
    state.mapVillaId = villa.id;

    document.querySelectorAll('.map-pin').forEach(function (pin) {
      pin.classList.toggle('is-selected', pin.getAttribute('data-villa-id') === villa.id);
    });

    document.querySelectorAll('[data-map-select]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-map-select') === villa.id);
    });

    if (mapDetailImg) {
      mapDetailImg.src = resolveAsset(villa.mapImage);
      mapDetailImg.alt = villa.mapAlt;
    }
    if (mapDetailStatus) {
      mapDetailStatus.textContent = villa.statusLabel;
      mapDetailStatus.className = 'status-pill status-pill--' + villa.status;
    }
    if (mapDetailCode) mapDetailCode.textContent = villa.code;
    if (mapDetailTitle) mapDetailTitle.textContent = villa.name;
    if (mapDetailDesc) mapDetailDesc.textContent = villa.tagline;
    if (mapDetailArea) mapDetailArea.textContent = villa.area + '\u00A0м²';
    if (mapDetailGuests) mapDetailGuests.textContent = 'до ' + villa.maxGuests + '\u00A0гостей';
    if (mapDetailWater) mapDetailWater.textContent = villa.waterDistance + '\u00A0м';

    if (mapDetailAmenities) {
      mapDetailAmenities.innerHTML = villa.amenities.map(function (a) {
        return '<li>' + a + '</li>';
      }).join('');
    }

    const stay = calcVillaStayPrice(villa, state.nights);
    if (mapDetailNightsLbl) {
      mapDetailNightsLbl.textContent = state.nights === 1
        ? 'Тариф за 1 ніч'
        : ('За ' + formatNights(state.nights) + (stay.discount > 0 ? ' (−10%)' : ''));
    }
    if (mapDetailPrice) {
      mapDetailPrice.textContent = formatMoney(stay.final);
    }
    if (mapChooseBtn) {
      mapChooseBtn.setAttribute('data-villa-id', villa.id);
    }
  }

  document.querySelectorAll('.map-pin').forEach(function (pin) {
    pin.addEventListener('click', function () {
      renderMapSelection(pin.getAttribute('data-villa-id'));
    });
    pin.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        renderMapSelection(pin.getAttribute('data-villa-id'));
      }
    });
  });

  document.querySelectorAll('[data-map-select]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      renderMapSelection(btn.getAttribute('data-map-select'));
    });
  });

  if (mapChooseBtn) {
    mapChooseBtn.addEventListener('click', function () {
      const vid = mapChooseBtn.getAttribute('data-villa-id') || state.mapVillaId;
      selectVillaForConstructor(vid, true);
    });
  }

  /* -------------------- 5. THERMAL SPA TEMPERATURE GUIDE (#spa) -------------------- */
  const spaScaleFill = document.getElementById('spa-scale-fill');
  const spaScaleThumb = document.getElementById('spa-scale-thumb');
  const spaScaleBadge = document.getElementById('spa-scale-badge');
  const spaPanel = document.getElementById('spa-panel');
  const spaOrder = document.getElementById('spa-order');
  const spaTempBig = document.getElementById('spa-temp-big');
  const spaStatTemp = document.getElementById('spa-stat-temp');
  const spaStatHumidity = document.getElementById('spa-stat-humidity');
  const spaStatSpec = document.getElementById('spa-stat-spec');
  const spaTitle = document.getElementById('spa-title');
  const spaSummary = document.getElementById('spa-summary');
  const spaHighlights = document.getElementById('spa-highlights');
  const spaSchedule = document.getElementById('spa-schedule');

  function renderSpaZone(zoneId) {
    const zone = DATA.spaZones.find(function (z) { return z.id === zoneId; });
    if (!zone) return;
    state.spaZoneId = zone.id;

    document.querySelectorAll('[data-spa-zone]').forEach(function (tab) {
      const active = tab.getAttribute('data-spa-zone') === zone.id;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (spaPanel) {
      spaPanel.setAttribute('aria-labelledby', 'spa-tab-' + zone.id);
    }

    document.querySelectorAll('[data-spa-img]').forEach(function (img) {
      img.classList.toggle('is-active', img.getAttribute('data-spa-img') === zone.id);
    });

    const clampedPct = Math.max(4, Math.min(96, zone.scalePercent));
    if (spaScaleFill) spaScaleFill.style.width = clampedPct + '%';
    if (spaScaleThumb) spaScaleThumb.style.left = clampedPct + '%';
    if (spaScaleBadge) spaScaleBadge.textContent = zone.temp;

    if (spaOrder) spaOrder.textContent = 'Зона ' + zone.order + ' / 04';
    if (spaTempBig) spaTempBig.textContent = zone.temp;
    if (spaStatTemp) spaStatTemp.textContent = zone.temp;
    if (spaStatHumidity) spaStatHumidity.textContent = zone.humidity;
    if (spaStatSpec) spaStatSpec.textContent = zone.depthOrSpec;
    if (spaTitle) spaTitle.textContent = zone.title;
    if (spaSummary) spaSummary.textContent = zone.summary;
    if (spaSchedule) spaSchedule.textContent = zone.schedule;

    if (spaHighlights) {
      spaHighlights.innerHTML = zone.highlights.map(function (item) {
        return '<li>' + item + '</li>';
      }).join('');
    }
  }

  document.querySelectorAll('[data-spa-zone]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      renderSpaZone(tab.getAttribute('data-spa-zone'));
    });
  });

  /* -------------------- 6. VILLA COLLECTION & FILTERING (#villas) -------------------- */
  const villasGrid = document.getElementById('villas-grid');
  const villasLiveSummary = document.getElementById('villas-live-summary');
  const villasResetBtn = document.getElementById('villas-reset-btn');
  const villasFilterNote = document.getElementById('villas-filter-note');
  const daySpaBanner = document.getElementById('day-spa-banner');
  const daySpaTotal = document.getElementById('day-spa-total');
  const daySpaBookBtn = document.getElementById('day-spa-book-btn');

  function renderVillasSection() {
    if (!villasGrid) return;

    // Sync filter pills UI
    document.querySelectorAll('[data-villa-filter]').forEach(function (pill) {
      pill.classList.toggle('is-active', pill.getAttribute('data-villa-filter') === state.filterFormat);
    });
    if (hbFormat) hbFormat.value = state.filterFormat;

    if (villasLiveSummary) {
      const discountLabel = state.nights >= 3 ? ' · <strong>−10%</strong>' : '';
      villasLiveSummary.innerHTML = 'Розрахунок на <strong>' + formatNights(state.nights) + '</strong> · <strong>' + formatGuests(state.guests) + '</strong>' + discountLabel;
    }

    // Day SPA banner toggle
    if (daySpaBanner) {
      const showDaySpa = state.filterFormat === 'day_spa';
      daySpaBanner.hidden = !showDaySpa;
      if (showDaySpa && daySpaTotal) {
        const passSum = DATA.daySpaPass.pricePerGuest * state.guests;
        daySpaTotal.textContent = formatMoney(passSum) + ' за ' + formatGuests(state.guests);
      }
    }

    // Filter villas by category & guest capacity
    let filtered = DATA.villas.filter(function (v) {
      const guestOk = state.filterByGuestsActive ? (v.maxGuests >= state.guests) : true;
      if (!guestOk) return false;
      if (state.filterFormat === 'lakefront') return v.lineType === 'lakefront';
      if (state.filterFormat === 'forest_tub') return v.lineType === 'forest' && v.hasPrivateTub;
      return true;
    });

    let fallbackMessage = '';
    if (filtered.length === 0) {
      // Graceful fallback when e.g. 5–6 guests + forest_tub is chosen (forest villas max 4 guests)
      filtered = DATA.villas.filter(function (v) {
        return v.maxGuests >= state.guests;
      });
      fallbackMessage = 'Лісові шале розраховані максимум на 4 гостей — нижче показано просторі озерні вілли з приватними купелями для компанії на ' + formatGuests(state.guests) + '.';
    } else if (state.filterByGuestsActive && state.guests > 2) {
      fallbackMessage = 'Відібрано вілли місткістю від ' + formatGuests(state.guests) + ' (' + filtered.length + ' із 6 резиденцій).';
    }

    if (villasFilterNote) {
      villasFilterNote.hidden = !fallbackMessage;
      villasFilterNote.textContent = fallbackMessage;
    }

    if (villasResetBtn) {
      villasResetBtn.hidden = !(state.filterFormat !== 'all' || state.filterByGuestsActive);
    }

    villasGrid.innerHTML = filtered.map(function (v) {
      const stay = calcVillaStayPrice(v, state.nights);
      const totalLabel = state.nights >= 3
        ? ('За ' + formatNights(state.nights) + ' зі знижкою −10%')
        : ('Сума за ' + formatNights(state.nights));

      const tagsHtml = v.amenities.map(function (t) {
        return '<li>' + t + '</li>';
      }).join('');

      return (
        '<article class="villa-card" data-card-villa="' + v.id + '">' +
          '<div class="villa-card__media">' +
            '<img src="' + resolveAsset(v.image) + '" alt="' + v.alt + '" class="villa-card__img" width="960" height="540">' +
            '<span class="status-pill status-pill--' + v.status + '">' + v.statusLabel + '</span>' +
            '<span class="villa-card__code">' + v.code + '</span>' +
          '</div>' +
          '<div class="villa-card__body">' +
            '<div class="villa-card__specs">' +
              '<span>' + v.area + '\u00A0м²</span>' +
              '<span>до ' + v.maxGuests + '\u00A0гостей</span>' +
              '<span>' + v.waterDistance + '\u00A0м до води</span>' +
            '</div>' +
            '<h3 class="villa-card__title">' + v.name + '</h3>' +
            '<p class="villa-card__desc">' + v.tagline + '</p>' +
            '<ul class="villa-card__tags">' + tagsHtml + '</ul>' +
            '<div class="villa-card__pricing">' +
              '<span class="villa-card__per-night">' + formatMoney(v.pricePerNight) + ' / ніч</span>' +
              '<div class="villa-card__total-wrap">' +
                '<span class="villa-card__total-lbl">' + totalLabel + '</span>' +
                '<strong class="villa-card__total">' + formatMoney(stay.final) + '</strong>' +
              '</div>' +
            '</div>' +
            '<div class="villa-card__actions">' +
              '<button type="button" class="btn btn--ghost-light villa-card__plan-btn" data-open-plan="' + v.id + '">Оглянути віллу та планування</button>' +
              '<button type="button" class="btn btn--primary villa-card__pick-btn" data-pick-villa="' + v.id + '">Обрати</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  document.querySelectorAll('[data-villa-filter]').forEach(function (pill) {
    pill.addEventListener('click', function () {
      state.filterFormat = pill.getAttribute('data-villa-filter');
      state.daySpaModeInBooking = (state.filterFormat === 'day_spa');
      renderVillasSection();
      updateBookingSummaryBanner();
    });
  });

  if (villasResetBtn) {
    villasResetBtn.addEventListener('click', function () {
      state.filterFormat = 'all';
      state.filterByGuestsActive = false;
      state.daySpaModeInBooking = false;
      syncAllPricingViews();
    });
  }

  if (daySpaBookBtn) {
    daySpaBookBtn.addEventListener('click', function () {
      state.daySpaModeInBooking = true;
      updateBookingSummaryBanner();
      const bookingSec = document.getElementById('booking');
      if (bookingSec) bookingSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const nameInput = document.getElementById('bf-name');
      if (nameInput) setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 450);
    });
  }

  if (villasGrid) {
    villasGrid.addEventListener('click', function (e) {
      const planBtn = e.target.closest('[data-open-plan]');
      if (planBtn) {
        openVillaModal(planBtn.getAttribute('data-open-plan'), planBtn);
        return;
      }
      const pickBtn = e.target.closest('[data-pick-villa]');
      if (pickBtn) {
        selectVillaForConstructor(pickBtn.getAttribute('data-pick-villa'), true);
      }
    });
  }

  /* -------------------- 7. ARCHITECTURAL FLOORPLAN MODAL -------------------- */
  const villaModal = document.getElementById('villa-modal');
  const vmClose = document.getElementById('vm-close');
  const vmPhotoWrap = document.getElementById('vm-photo-wrap');
  const vmSvgHolder = document.getElementById('vm-svg-holder');
  const vmOrient = document.getElementById('vm-orient');
  const vmStatus = document.getElementById('vm-status');
  const vmTitle = document.getElementById('vm-title');
  const vmDesc = document.getElementById('vm-desc');
  const vmArea = document.getElementById('vm-area');
  const vmGuests = document.getElementById('vm-guests');
  const vmWater = document.getElementById('vm-water');
  const vmBedrooms = document.getElementById('vm-bedrooms');
  const vmAmenities = document.getElementById('vm-amenities');
  const vmRules = document.getElementById('vm-rules');
  const vmNightsLabel = document.getElementById('vm-nights-label');
  const vmTotalPrice = document.getElementById('vm-total-price');
  const vmSelectBtn = document.getElementById('vm-select-btn');

  function buildFloorplanSVG(villa) {
    const isPoolFlagship = villa.id === 'v06';
    const isTwoBedroom = villa.id === 'v04' || villa.id === 'v06';

    const waterFeatureBlock = isPoolFlagship
      ? '<rect x="336" y="28" width="156" height="68" rx="8" fill="#0D9488" fill-opacity="0.35" stroke="#2DD4BF" stroke-width="1.8"/>' +
        '<text x="414" y="60" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#CCFBF1">Інфініті-басейн 10 м</text>' +
        '<text x="414" y="77" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#2DD4BF">+34 °C · Приватний</text>'
      : '<circle cx="430" cy="68" r="26" fill="#0D9488" fill-opacity="0.35" stroke="#2DD4BF" stroke-width="1.8"/>' +
        '<text x="430" y="72" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" fill="#CCFBF1">+38 °C</text>' +
        '<text x="430" y="110" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#93C5FD">' + villa.planSpecs.featureLabel + '</text>';

    const bedroomBlock = isTwoBedroom
      ? '<rect x="26" y="28" width="142" height="86" rx="6" fill="#0E223B" stroke="#60A5FA" stroke-width="1.4"/>' +
        '<text x="97" y="68" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#E0F2FE">Майстер-спальня 1</text>' +
        '<text x="97" y="85" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#93C5FD">King-size · Ванна</text>' +
        '<rect x="26" y="122" width="142" height="82" rx="6" fill="#0E223B" stroke="#60A5FA" stroke-width="1.4"/>' +
        '<text x="97" y="160" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#E0F2FE">Спальня 2</text>' +
        '<text x="97" y="177" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#93C5FD">' + villa.planSpecs.bedroomArea + '</text>'
      : '<rect x="26" y="28" width="142" height="176" rx="6" fill="#0E223B" stroke="#60A5FA" stroke-width="1.4"/>' +
        '<rect x="44" y="64" width="76" height="62" rx="5" fill="#153154" stroke="#38BDF8" stroke-opacity="0.6"/>' +
        '<text x="97" y="152" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#E0F2FE">Панорамна спальня</text>' +
        '<text x="97" y="169" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#93C5FD">' + villa.planSpecs.bedroomArea + '</text>';

    return (
      '<svg viewBox="0 0 520 232" role="img" aria-label="Схема планування ' + villa.name + '">' +
        '<rect width="520" height="232" rx="10" fill="#06101E"/>' +
        /* Terrace Zone */
        '<rect x="322" y="18" width="180" height="196" rx="8" fill="#0A1B30" stroke="#38BDF8" stroke-dasharray="5 4" stroke-width="1.4"/>' +
        waterFeatureBlock +
        '<text x="412" y="174" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#BAE6FD">Видова тераса</text>' +
        '<text x="412" y="191" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#7DD3FC">' + villa.planSpecs.terraceArea + ' · До води ' + villa.waterDistance + ' м</text>' +
        /* Interior Shell */
        '<rect x="18" y="18" width="304" height="196" rx="8" fill="#0B192E" stroke="#93C5FD" stroke-width="1.8"/>' +
        bedroomBlock +
        /* Living & Fireplace */
        '<rect x="176" y="28" width="138" height="176" rx="6" fill="#0E223B" stroke="#38BDF8" stroke-width="1.4"/>' +
        '<circle cx="245" cy="64" r="13" fill="#163659" stroke="#2DD4BF" stroke-width="1.5"/>' +
        '<text x="245" y="68" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#2DD4BF">Камін</text>' +
        '<text x="245" y="128" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#FFFFFF">Вітальня зі склом</text>' +
        '<text x="245" y="146" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#93C5FD">' + villa.planSpecs.livingArea + '</text>' +
        /* Frameless Glass Wall Indicator */
        '<line x1="322" y1="28" x2="322" y2="204" stroke="#2DD4BF" stroke-width="3.2"/>' +
      '</svg>'
    );
  }

  function openVillaModal(villaId, triggerEl) {
    const villa = getVillaById(villaId);
    state.modalVillaId = villa.id;
    state.lastFocusedEl = triggerEl || document.activeElement;

    if (vmPhotoWrap) {
      vmPhotoWrap.innerHTML =
        '<img src="' + resolveAsset(villa.image) + '" alt="' + villa.alt + '" class="vm-photo" width="960" height="540">' +
        '<span class="vm-code-badge">' + villa.code + '</span>';
    }
    if (vmOrient) vmOrient.textContent = villa.planSpecs.orientation;
    if (vmSvgHolder) vmSvgHolder.innerHTML = buildFloorplanSVG(villa);
    if (vmStatus) {
      vmStatus.textContent = villa.statusLabel;
      vmStatus.className = 'status-pill status-pill--' + villa.status;
    }
    if (vmTitle) vmTitle.textContent = villa.name;
    if (vmDesc) vmDesc.textContent = villa.tagline;
    if (vmArea) vmArea.textContent = villa.area + '\u00A0м²';
    if (vmGuests) vmGuests.textContent = 'до ' + villa.maxGuests + '\u00A0гостей';
    if (vmWater) vmWater.textContent = villa.waterDistance + '\u00A0м';
    if (vmBedrooms) vmBedrooms.textContent = villa.bedrooms;
    if (vmRules) vmRules.textContent = villa.rules;

    if (vmAmenities) {
      vmAmenities.innerHTML = villa.amenities.map(function (a) {
        return '<li>' + a + '</li>';
      }).join('');
    }

    const stay = calcVillaStayPrice(villa, state.nights);
    if (vmNightsLabel) {
      vmNightsLabel.textContent = 'Сума за ' + formatNights(state.nights) + (stay.discount > 0 ? ' (−10%)' : '');
    }
    if (vmTotalPrice) vmTotalPrice.textContent = formatMoney(stay.final);

    if (villaModal) {
      villaModal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (vmClose) vmClose.focus();
    }
  }

  function closeVillaModal() {
    if (!villaModal || villaModal.hidden) return;
    villaModal.hidden = true;
    if (vmPhotoWrap) {
      vmPhotoWrap.innerHTML = '<span class="vm-code-badge">V-01</span>';
    }
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus({ preventScroll: true });
    }
  }

  if (vmClose) vmClose.addEventListener('click', closeVillaModal);
  if (villaModal) {
    villaModal.addEventListener('click', function (e) {
      if (e.target === villaModal) closeVillaModal();
    });
  }
  if (vmSelectBtn) {
    vmSelectBtn.addEventListener('click', function () {
      const chosen = state.modalVillaId || 'v01';
      closeVillaModal();
      selectVillaForConstructor(chosen, true);
    });
  }

  /* -------------------- 8. LIVE WEEKEND CONSTRUCTOR (#calculator) -------------------- */
  const calcVillaSelect = document.getElementById('calc-villa-select');
  const calcVillaMeta = document.getElementById('calc-villa-meta');
  const calcNightsMinus = document.getElementById('calc-nights-minus');
  const calcNightsPlus = document.getElementById('calc-nights-plus');
  const calcNightsVal = document.getElementById('calc-nights-val');
  const calcDiscountHint = document.getElementById('calc-discount-hint');
  const calcGuestsMinus = document.getElementById('calc-guests-minus');
  const calcGuestsPlus = document.getElementById('calc-guests-plus');
  const calcGuestsVal = document.getElementById('calc-guests-val');
  const calcCapacityHint = document.getElementById('calc-capacity-hint');
  const calcExpContainer = document.getElementById('calc-experiences');

  const receiptVillaName = document.getElementById('receipt-villa-name');
  const receiptVillaCode = document.getElementById('receipt-villa-code');
  const receiptDatesLine = document.getElementById('receipt-dates-line');
  const receiptLines = document.getElementById('receipt-lines');
  const receiptDiscountRow = document.getElementById('receipt-discount-row');
  const receiptDiscountVal = document.getElementById('receipt-discount-val');
  const receiptTotal = document.getElementById('receipt-total');
  const calcLockBtn = document.getElementById('calc-lock-btn');

  function initCalculator() {
    if (calcVillaSelect) {
      calcVillaSelect.innerHTML = DATA.villas.map(function (v) {
        return '<option value="' + v.id + '">' + v.code + ' · ' + v.name + ' (' + formatMoney(v.pricePerNight) + '/ніч)</option>';
      }).join('');
      calcVillaSelect.value = state.calcVillaId;

      calcVillaSelect.addEventListener('change', function () {
        state.calcVillaId = calcVillaSelect.value;
        state.daySpaModeInBooking = false;
        const chosen = getVillaById(state.calcVillaId);
        if (state.guests > chosen.maxGuests) {
          state.guests = chosen.maxGuests;
        }
        syncAllPricingViews();
      });
    }

    if (calcExpContainer) {
      calcExpContainer.innerHTML = DATA.experiences.map(function (exp) {
        const checked = state.selectedExperiences.has(exp.id);
        return (
          '<label class="exp-card' + (checked ? ' is-checked' : '') + '" data-exp-card="' + exp.id + '">' +
            '<input type="checkbox" class="exp-card__check" value="' + exp.id + '"' + (checked ? ' checked' : '') + '>' +
            '<span class="exp-card__body">' +
              '<span class="exp-card__title">' + exp.title + '</span>' +
              '<span class="exp-card__sub">' + exp.subtitle + '</span>' +
              '<span class="exp-card__price">' + exp.priceHint + '</span>' +
            '</span>' +
          '</label>'
        );
      }).join('');

      calcExpContainer.addEventListener('change', function (e) {
        const cb = e.target.closest('.exp-card__check');
        if (!cb) return;
        const id = cb.value;
        if (cb.checked) {
          state.selectedExperiences.add(id);
        } else {
          state.selectedExperiences.delete(id);
        }
        const card = cb.closest('.exp-card');
        if (card) card.classList.toggle('is-checked', cb.checked);
        state.daySpaModeInBooking = false;
        renderCalculator();
        updateBookingSummaryBanner();
      });
    }
  }

  function calculateBreakdown() {
    const villa = getVillaById(state.calcVillaId);
    const stay = calcVillaStayPrice(villa, state.nights);
    const expItems = [];
    let expSum = 0;

    DATA.experiences.forEach(function (exp) {
      if (!state.selectedExperiences.has(exp.id)) return;
      let cost = exp.price;
      let labelSuffix = '';
      if (exp.pricingType === 'per_guest_night') {
        cost = exp.price * state.guests * state.nights;
        labelSuffix = ' (' + state.guests + ' × ' + formatNights(state.nights) + ')';
      }
      expSum += cost;
      expItems.push({
        id: exp.id,
        title: exp.title + labelSuffix,
        cost: cost
      });
    });

    return {
      villa: villa,
      stayRaw: stay.raw,
      discount: stay.discount,
      stayFinal: stay.final,
      expItems: expItems,
      expSum: expSum,
      grandTotal: stay.final + expSum
    };
  }

  function renderCalculator() {
    const calc = calculateBreakdown();
    const villa = calc.villa;

    if (calcVillaSelect && calcVillaSelect.value !== villa.id) {
      calcVillaSelect.value = villa.id;
    }
    if (calcVillaMeta) {
      calcVillaMeta.textContent = 'Площа ' + villa.area + '\u00A0м² · до ' + villa.maxGuests + '\u00A0гостей · ' + villa.waterDistance + '\u00A0м до води · ' + villa.amenities[0];
    }
    if (calcNightsVal) calcNightsVal.textContent = formatNights(state.nights);
    if (calcGuestsVal) calcGuestsVal.textContent = formatGuests(state.guests);

    if (calcDiscountHint) {
      calcDiscountHint.textContent = state.nights >= 3
        ? ('Активна знижка −10% на проживання: економія ' + formatMoney(calc.discount))
        : 'Від 3 ночей діє автоматична знижка −10% на проживання';
    }

    if (calcCapacityHint) {
      if (state.guests > villa.maxGuests) {
        calcCapacityHint.textContent = 'Увага: обрана вілла розрахована до ' + villa.maxGuests + ' гостей. Рекомендуємо V-04 або V-06.';
      } else {
        calcCapacityHint.textContent = 'Комфортне розміщення у вибраній віллі: до ' + villa.maxGuests + ' гостей';
      }
    }

    if (receiptVillaName) receiptVillaName.textContent = villa.name;
    if (receiptVillaCode) receiptVillaCode.textContent = villa.code;
    if (receiptDatesLine) {
      receiptDatesLine.textContent =
        formatHumanDate(state.checkIn) + ' — ' + formatHumanDate(state.checkOut) +
        ' · ' + formatNights(state.nights) + ' · ' + formatGuests(state.guests);
    }

    if (receiptLines) {
      const linesHtml = [
        '<li class="receipt__line">' +
          '<span>Проживання (' + formatNights(state.nights) + ' × ' + formatMoney(villa.pricePerNight) + ')</span>' +
          '<strong>' + formatMoney(calc.stayRaw) + '</strong>' +
        '</li>'
      ];
      calc.expItems.forEach(function (item) {
        linesHtml.push(
          '<li class="receipt__line">' +
            '<span>' + item.title + '</span>' +
            '<strong>' + formatMoney(item.cost) + '</strong>' +
          '</li>'
        );
      });
      receiptLines.innerHTML = linesHtml.join('');
    }

    if (receiptDiscountRow && receiptDiscountVal) {
      receiptDiscountRow.hidden = calc.discount === 0;
      receiptDiscountVal.textContent = '−' + formatMoney(calc.discount);
    }

    if (receiptTotal) receiptTotal.textContent = formatMoney(calc.grandTotal);
  }

  function selectVillaForConstructor(villaId, scrollToCalc) {
    const villa = getVillaById(villaId);
    state.calcVillaId = villa.id;
    state.daySpaModeInBooking = false;
    if (state.guests > villa.maxGuests) {
      state.guests = villa.maxGuests;
    }
    syncAllPricingViews();
    if (scrollToCalc) {
      const calcSec = document.getElementById('calculator');
      if (calcSec) calcSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  if (calcNightsMinus) {
    calcNightsMinus.addEventListener('click', function () {
      if (state.nights > 1) {
        state.nights -= 1;
        state.checkOut = addDays(state.checkIn, state.nights);
        state.daySpaModeInBooking = false;
        syncAllPricingViews();
      }
    });
  }

  if (calcNightsPlus) {
    calcNightsPlus.addEventListener('click', function () {
      if (state.nights < 7) {
        state.nights += 1;
        state.checkOut = addDays(state.checkIn, state.nights);
        state.daySpaModeInBooking = false;
        syncAllPricingViews();
      }
    });
  }

  if (calcGuestsMinus) {
    calcGuestsMinus.addEventListener('click', function () {
      if (state.guests > 1) {
        state.guests -= 1;
        syncAllPricingViews();
      }
    });
  }

  if (calcGuestsPlus) {
    calcGuestsPlus.addEventListener('click', function () {
      if (state.guests < 6) {
        state.guests += 1;
        const currentVilla = getVillaById(state.calcVillaId);
        if (state.guests > currentVilla.maxGuests) {
          const biggerVilla = DATA.villas.find(function (v) { return v.maxGuests >= state.guests; });
          if (biggerVilla) state.calcVillaId = biggerVilla.id;
        }
        syncAllPricingViews();
      }
    });
  }

  if (calcLockBtn) {
    calcLockBtn.addEventListener('click', function () {
      state.daySpaModeInBooking = false;
      updateBookingSummaryBanner();
      const bookingEl = document.getElementById('booking');
      if (bookingEl) bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const nameInput = document.getElementById('bf-name');
      if (nameInput) setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 450);
    });
  }

  /* -------------------- 9. FAQ ACCORDION -------------------- */
  const faqList = document.getElementById('faq-list');

  function initFaq() {
    if (!faqList) return;
    faqList.innerHTML = DATA.faqs.map(function (item, idx) {
      const expanded = idx === 0;
      const ansId = 'faq-ans-' + idx;
      return (
        '<div class="faq-item">' +
          '<button type="button" class="faq-trigger" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-controls="' + ansId + '">' +
            '<span>' + item.q + '</span>' +
            '<span class="faq-trigger__icon" aria-hidden="true">+</span>' +
          '</button>' +
          '<div class="faq-answer" id="' + ansId + '"' + (expanded ? '' : ' hidden') + '>' +
            item.a +
          '</div>' +
        '</div>'
      );
    }).join('');

    faqList.addEventListener('click', function (e) {
      const btn = e.target.closest('.faq-trigger');
      if (!btn) return;
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      const panelId = btn.getAttribute('aria-controls');
      const panel = document.getElementById(panelId);
      btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      if (panel) panel.hidden = isOpen;
    });
  }

  /* -------------------- 10. BOOKING FORM, +380 MASK & CONFIRMATION -------------------- */
  const formSummaryTotal = document.getElementById('form-summary-total');
  const formSummaryText = document.getElementById('form-summary-text');
  const bookingForm = document.getElementById('booking-form');
  const bfName = document.getElementById('bf-name');
  const bfNameErr = document.getElementById('bf-name-err');
  const bfPhone = document.getElementById('bf-phone');
  const bfPhoneErr = document.getElementById('bf-phone-err');

  const confirmModal = document.getElementById('confirm-modal');
  const cmClose = document.getElementById('cm-close');
  const cmDone = document.getElementById('cm-done');
  const cmRef = document.getElementById('cm-ref');
  const cmDetails = document.getElementById('cm-details');

  function updateBookingSummaryBanner() {
    if (!formSummaryTotal || !formSummaryText) return;

    if (state.daySpaModeInBooking) {
      const sum = DATA.daySpaPass.pricePerGuest * state.guests;
      formSummaryTotal.textContent = formatMoney(sum);
      formSummaryText.textContent =
        'Денний SPA-візит без ночівлі (' + formatHumanDate(state.checkIn) + ') · ' +
        formatGuests(state.guests) + ' · 09:00–22:00';
      return;
    }

    const calc = calculateBreakdown();
    const expCount = calc.expItems.length;
    const expNote = expCount > 0
      ? (' · Додаткових вражень: ' + expCount)
      : ' · Безлімітний SPA включено';

    formSummaryTotal.textContent = formatMoney(calc.grandTotal);
    formSummaryText.textContent =
      calc.villa.code + ' ' + calc.villa.name + ' · ' +
      formatHumanDate(state.checkIn) + ' — ' + formatHumanDate(state.checkOut) +
      ' (' + formatNights(state.nights) + ', ' + formatGuests(state.guests) + ')' + expNote;
  }

  // Ukrainian +380 phone mask formatter
  function formatUaPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('380')) {
      digits = digits.slice(3);
    } else if (digits.startsWith('80')) {
      digits = digits.slice(2);
    } else if (digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    digits = digits.slice(0, 9);

    let out = '+380';
    if (digits.length > 0) {
      out += ' (' + digits.slice(0, 2);
      if (digits.length >= 2) out += ')';
    } else {
      out += ' ';
    }
    if (digits.length > 2) {
      out += ' ' + digits.slice(2, 5);
    }
    if (digits.length > 5) {
      out += '-' + digits.slice(5, 7);
    }
    if (digits.length > 7) {
      out += '-' + digits.slice(7, 9);
    }
    return { formatted: out, subscriberDigits: digits.length };
  }

  if (bfPhone) {
    bfPhone.addEventListener('input', function () {
      const res = formatUaPhone(bfPhone.value);
      bfPhone.value = res.formatted;
      if (res.subscriberDigits === 9) {
        bfPhone.classList.remove('is-invalid');
        if (bfPhoneErr) bfPhoneErr.hidden = true;
      }
    });

    bfPhone.addEventListener('focus', function () {
      if (!bfPhone.value.trim()) {
        bfPhone.value = '+380 ';
      }
    });
  }

  if (bfName) {
    bfName.addEventListener('input', function () {
      if (bfName.value.trim().length >= 2) {
        bfName.classList.remove('is-invalid');
        if (bfNameErr) bfNameErr.hidden = true;
      }
    });
  }

  document.querySelectorAll('[data-channel]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.channel = btn.getAttribute('data-channel');
      document.querySelectorAll('[data-channel]').forEach(function (b) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-checked', active ? 'true' : 'false');
      });
    });
  });

  function closeConfirmModal() {
    if (!confirmModal || confirmModal.hidden) return;
    confirmModal.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus({ preventScroll: true });
    }
  }

  if (cmClose) cmClose.addEventListener('click', closeConfirmModal);
  if (cmDone) cmDone.addEventListener('click', closeConfirmModal);
  if (confirmModal) {
    confirmModal.addEventListener('click', function (e) {
      if (e.target === confirmModal) closeConfirmModal();
    });
  }

  if (bookingForm) {
    bookingForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const guestName = bfName ? bfName.value.trim() : '';
      const phoneParsed = formatUaPhone(bfPhone ? bfPhone.value : '');

      let valid = true;
      if (guestName.length < 2) {
        valid = false;
        if (bfName) bfName.classList.add('is-invalid');
        if (bfNameErr) bfNameErr.hidden = false;
      } else {
        if (bfName) bfName.classList.remove('is-invalid');
        if (bfNameErr) bfNameErr.hidden = true;
      }

      if (phoneParsed.subscriberDigits < 9) {
        valid = false;
        if (bfPhone) bfPhone.classList.add('is-invalid');
        if (bfPhoneErr) bfPhoneErr.hidden = false;
      } else {
        if (bfPhone) bfPhone.classList.remove('is-invalid');
        if (bfPhoneErr) bfPhoneErr.hidden = true;
      }

      if (!valid) return;

      const calc = calculateBreakdown();
      const refNum = 'OZ-' + String(1000 + Math.floor(Math.random() * 8999));
      if (cmRef) cmRef.textContent = 'Запит № ' + refNum + ' зафіксовано';

      const targetTitle = state.daySpaModeInBooking
        ? 'Денний SPA-візит Thermal Day Pass'
        : (calc.villa.code + ' · ' + calc.villa.shortName);
      const targetSum = state.daySpaModeInBooking
        ? formatMoney(DATA.daySpaPass.pricePerGuest * state.guests)
        : formatMoney(calc.grandTotal);
      const datesLabel = state.daySpaModeInBooking
        ? formatHumanDate(state.checkIn) + ' (09:00–22:00)'
        : (formatHumanDate(state.checkIn) + ' — ' + formatHumanDate(state.checkOut) + ' (' + formatNights(state.nights) + ')');

      if (cmDetails) {
        cmDetails.innerHTML =
          '<div class="confirm-details__row"><span>Гість:</span><strong>' + guestName.replace(/[<>&]/g, '') + '</strong></div>' +
          '<div class="confirm-details__row"><span>Формат:</span><strong>' + targetTitle + '</strong></div>' +
          '<div class="confirm-details__row"><span>Дати та гості:</span><strong>' + datesLabel + ', ' + formatGuests(state.guests) + '</strong></div>' +
          '<div class="confirm-details__row"><span>Канал зв’язку:</span><strong>' + state.channel + ' · ' + phoneParsed.formatted + '</strong></div>' +
          '<div class="confirm-details__row"><span>Попередня сума:</span><strong>' + targetSum + '</strong></div>';
      }

      state.lastFocusedEl = document.getElementById('bf-submit');
      if (confirmModal) {
        confirmModal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (cmDone) cmDone.focus();
      }
    });
  }

  /* -------------------- GLOBAL ESCAPE KEY HANDLER -------------------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (villaModal && !villaModal.hidden) {
        closeVillaModal();
      } else if (confirmModal && !confirmModal.hidden) {
        closeConfirmModal();
      } else if (mobileDrawer && !mobileDrawer.hidden) {
        setDrawerOpen(false);
      }
    }
  });

  /* -------------------- MASTER SYNC PIPELINE -------------------- */
  function syncAllPricingViews() {
    syncDatesAndNightsUI();
    renderMapSelection(state.mapVillaId);
    renderVillasSection();
    renderCalculator();
    updateBookingSummaryBanner();
  }

  // Boot sequence
  initHeroBookingBar();
  initCalculator();
  initFaq();
  applyHeroMode('evening');
  renderSpaZone('infinity');
  syncAllPricingViews();
})();
