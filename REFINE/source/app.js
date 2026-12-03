(() => {
  'use strict';
  const D = window.REFINE_DATA;
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const money = value => new Intl.NumberFormat('uk-UA').format(value) + ' ₴';
  let selected = new Set(D.packages.risk.zones);
  let classId = 'compact';
  let problemId = 'dull';
  let transferred = null;
  let returnFocus = null;
  let currentZoom = 100;
  let activePhoto = null;

  const priceFor = zone => Math.round(zone.price * D.classes[classId].factor);
  const selectedZones = () => D.zones.filter(zone => selected.has(zone.id));
  const total = () => selectedZones().reduce((sum, zone) => sum + priceFor(zone), 0);
  const sameZones = ids => ids.length === selected.size && ids.every(id => selected.has(id));
  const goToBooking = () => {
    const bookingEl = $('#booking');
    bookingEl.classList.add('is-visible');
    bookingEl.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    $('#name').focus({preventScroll: true});
  };

  // Scroll-reveal sections via IntersectionObserver (respects prefers-reduced-motion)
  const revealSections = $$('.reveal-section');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('js-reveal');
    const vh = window.innerHeight || document.documentElement.clientHeight;
    revealSections.forEach(sec => {
      if (sec.getBoundingClientRect().top < vh * 0.92) sec.classList.add('is-visible');
    });
    const revealObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObs.unobserve(entry.target);
        }
      });
    }, {threshold: 0.01, rootMargin: '0px 0px 0px 0px'});
    revealSections.forEach(sec => {
      if (!sec.classList.contains('is-visible')) revealObs.observe(sec);
    });
  } else {
    revealSections.forEach(sec => sec.classList.add('is-visible'));
  }

  // Hero Interactive Surface Light Inspector ("Лампа контролю ЛФП — наживо")
  const INSPECTOR_MODES = {
    before: {
      badge: 'До корекції: мийна павутинка та тьмяний рефлекс',
      spectrum: '4500K · ТОЧКОВИЙ ПРОМІНЬ',
      gloss: '64 GU',
      glossPct: '64%',
      shield: '0 мкм',
      shieldSub: 'Відкритий лак без захисту',
      hydro: '48°',
      hydroSub: 'Слабке водовідштовхування'
    },
    polish: {
      badge: 'Дзеркальне полірування: чиста геометрія бліку',
      spectrum: '5000K · ЛІНІЙНИЙ КОНТРОЛЬ',
      gloss: '96.8 GU',
      glossPct: '96.8%',
      shield: 'Резерв лаку',
      shieldSub: 'Двоступенева корекція',
      hydro: '76°',
      hydroSub: 'Очищена гладка поверхня'
    },
    ppf: {
      badge: 'Бронеплівка PPF 210 мкм + SiO₂',
      spectrum: '5000K · CRI 98',
      gloss: '99.2 GU',
      glossPct: '99.2%',
      shield: '210 мкм PPF',
      shieldSub: 'Поліуретан + кераміка',
      hydro: '115°',
      hydroSub: 'Пружна крапля води'
    }
  };
  const inspectorTabs = $$('[data-inspector-mode]');
  const inspectorFrames = $$('[data-inspector-img]');
  const inspectorScan = $('#inspector-scan');
  function setInspectorMode(modeId, animateScan = true) {
    const cfg = INSPECTOR_MODES[modeId];
    if (!cfg) return;
    inspectorTabs.forEach(tab => {
      const active = tab.dataset.inspectorMode === modeId;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    inspectorFrames.forEach(img => {
      img.classList.toggle('is-active', img.dataset.inspectorImg === modeId);
    });
    if ($('#inspector-state-badge')) $('#inspector-state-badge').textContent = cfg.badge;
    if ($('#inspector-spectrum')) $('#inspector-spectrum').textContent = cfg.spectrum;
    if ($('#metric-gloss')) $('#metric-gloss').textContent = cfg.gloss;
    if ($('#metric-gloss-bar')) $('#metric-gloss-bar').style.width = cfg.glossPct;
    if ($('#metric-shield')) $('#metric-shield').textContent = cfg.shield;
    if ($('#metric-shield-sub')) $('#metric-shield-sub').textContent = cfg.shieldSub;
    if ($('#metric-hydro')) $('#metric-hydro').textContent = cfg.hydro;
    if ($('#metric-hydro-sub')) $('#metric-hydro-sub').textContent = cfg.hydroSub;
    if (animateScan && inspectorScan && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      inspectorScan.classList.remove('is-scanning');
      void inspectorScan.offsetWidth;
      inspectorScan.classList.add('is-scanning');
    }
  }
  inspectorTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setInspectorMode(tab.dataset.inspectorMode, true));
    tab.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const nextIdx = (idx + (event.key === 'ArrowRight' ? 1 : -1) + inspectorTabs.length) % inspectorTabs.length;
        inspectorTabs[nextIdx].focus();
        setInspectorMode(inspectorTabs[nextIdx].dataset.inspectorMode, true);
      }
    });
  });

  // Mobile navigation remains in normal keyboard order; Escape returns to its trigger.
  const menu = $('.menu-toggle');
  const closeMenu = () => {
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Відкрити меню');
    $('#navigation').classList.remove('is-open');
  };
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    $('#navigation').classList.toggle('is-open', open);
  });
  $$('#navigation a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.header')) closeMenu();
  });
  matchMedia('(min-width: 861px)').addEventListener('change', closeMenu);

  $('#service-list').innerHTML = D.services.map((service, i) => `<article class="service-row"><span class="service-number">0${i + 1}</span><div><h3>${service.name}</h3><p>${service.description}</p></div><div class="service-info"><small>${service.time}</small>${service.id === 'film' ? '<a href="#protection">За зонами <span class="arrow" aria-hidden="true"></span></a>' : `<span>${service.price}</span>`}</div></article>`).join('');

  $('#zone-list').innerHTML = D.zones.map((zone, i) => `<button type="button" class="zone-button" data-zone="${zone.id}" aria-pressed="false"><span class="zone-index">${String(i + 1).padStart(2, '0')}</span><span>${zone.name}</span><span class="zone-price"></span></button>`).join('');

  function setZoneHover(id, active) {
    $$(`[data-zone="${id}"]`).forEach(el => el.classList.toggle('is-hovered', active));
  }

  function renderProtection() {
    D.zones.forEach(zone => {
      const pressed = selected.has(zone.id);
      $$(`[data-zone="${zone.id}"], [data-modal-zone="${zone.id}"]`).forEach(button => button.setAttribute('aria-pressed', String(pressed)));
      $(`.zone-button[data-zone="${zone.id}"] .zone-price`).textContent = money(priceFor(zone));
    });
    let matched = null;
    $$('[data-package]').forEach(button => {
      const id = button.dataset.package, active = sameZones(D.packages[id].zones);
      button.setAttribute('aria-pressed', String(active));
      if (active) matched = id;
    });
    $('#selection-title').textContent = matched ? D.packages[matched].name : selected.size ? 'Власний набір' : 'Оберіть першу зону';
    $('#selected-list').innerHTML = selectedZones().map(zone => `<div class="selected-row"><span>${zone.name}</span><span>${money(priceFor(zone))}</span></div>`).join('') || '<p class="empty-selection">Додайте зони на схемі або оберіть готовий набір.</p>';
    const currentTotal = money(total());
    const countText = `Обрано ${selected.size} з ${D.zones.length} зон`;
    const isEmpty = selected.size === 0;
    $('#total-price').textContent = currentTotal;
    $('#compact-total').textContent = currentTotal;
    $('#modal-total-price').textContent = currentTotal;
    $('#compact-count').textContent = countText;
    $('#zone-count').textContent = countText;
    $('#modal-zone-count').textContent = countText;
    $('#book-config').disabled = isEmpty;
    $('#sticky-book-config').disabled = isEmpty;
    $('#modal-book-config').disabled = isEmpty;
    $('#modal-reset-zones').disabled = isEmpty;
    $('#reset-zones').disabled = isEmpty;
    $('#class-note').textContent = `Базова вартість ×${D.classes[classId].factor.toFixed(2).replace('.', ',')}. Ціна кожної зони вказана за весь комплект деталей.`;
  }

  function toggleZone(id) {
    selected.has(id) ? selected.delete(id) : selected.add(id);
    renderProtection();
  }

  $$('[data-zone]').forEach(button => {
    const zId = button.dataset.zone;
    button.addEventListener('click', () => toggleZone(zId));
    button.addEventListener('pointerenter', () => setZoneHover(zId, true));
    button.addEventListener('pointerleave', () => setZoneHover(zId, false));
    button.addEventListener('focus', () => setZoneHover(zId, true));
    button.addEventListener('blur', () => setZoneHover(zId, false));
    if (button.tagName.toLowerCase() === 'g') {
      button.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleZone(zId);
        }
      });
    }
  });

  $$('[data-modal-zone]').forEach(button => {
    button.addEventListener('click', () => toggleZone(button.dataset.modalZone));
    button.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleZone(button.dataset.modalZone);
      }
    });
  });

  $$('[data-package]').forEach(button => button.addEventListener('click', () => {
    selected = new Set(D.packages[button.dataset.package].zones);
    renderProtection();
  }));
  $('#car-class').addEventListener('change', event => {
    classId = event.target.value;
    renderProtection();
  });
  const resetAllZones = () => {
    selected.clear();
    renderProtection();
  };
  $('#reset-zones').addEventListener('click', resetAllZones);
  $('#modal-reset-zones').addEventListener('click', resetAllZones);

  function applyConfigToBooking() {
    if (!selected.size) return;
    transferred = {
      service: 'film',
      text: `Захисна плівка · ${D.classes[classId].name}. Зони: ${selectedZones().map(z => z.name).join(', ')}. Орієнтовна вартість: ${money(total())}.`
    };
    showChoice();
    goToBooking();
  }

  $('#book-config').addEventListener('click', applyConfigToBooking);
  $('#sticky-book-config').addEventListener('click', applyConfigToBooking);
  $('#modal-book-config').addEventListener('click', () => {
    if (!selected.size) return;
    returnFocus = null;
    $('#diagram-dialog').close();
    document.body.style.overflow = '';
    applyConfigToBooking();
  });

  // Hide sticky bar when main price block is already visible in viewport to prevent duplicate price display
  const stickyBar = $('#config-sticky-bar');
  const mainPriceBlock = $('#main-price-block');
  if ('IntersectionObserver' in window && stickyBar && mainPriceBlock) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        stickyBar.classList.toggle('is-docked-hidden', entry.isIntersecting);
      });
    }, {threshold: 0.15});
    observer.observe(mainPriceBlock);
  }

  // Zoomable Diagram Modal: initial zoom 100% always shows the entire car
  const zoomLevels = [100, 150, 200];
  function setDiagramZoom(level) {
    currentZoom = level;
    const stage = $('#diagram-zoom-stage');
    stage.setAttribute('data-zoom-level', String(level));
    $$('[data-zoom]').forEach(btn => {
      const active = Number(btn.dataset.zoom) === level;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    $('#zoom-out').disabled = level <= zoomLevels[0];
    $('#zoom-in').disabled = level >= zoomLevels[zoomLevels.length - 1];
    if (level === 100) {
      const vp = $('#diagram-zoom-viewport');
      if (vp) {
        vp.scrollLeft = 0;
        vp.scrollTop = 0;
      }
    }
  }
  $$('[data-zoom]').forEach(btn => btn.addEventListener('click', () => setDiagramZoom(Number(btn.dataset.zoom))));
  $('#zoom-out').addEventListener('click', () => {
    const idx = zoomLevels.indexOf(currentZoom);
    if (idx > 0) setDiagramZoom(zoomLevels[idx - 1]);
  });
  $('#zoom-in').addEventListener('click', () => {
    const idx = zoomLevels.indexOf(currentZoom);
    if (idx < zoomLevels.length - 1) setDiagramZoom(zoomLevels[idx + 1]);
  });
  setDiagramZoom(100);

  renderProtection();

  // Procedure Comparison
  $('#problems').innerHTML = D.problems.map(problem => `<button type="button" data-problem="${problem.id}" aria-pressed="false">${problem.name}</button>`).join('');
  function syncComparisonDetails() {
    const isDesktop = window.innerWidth > 860;
    $$('#comparison-table .procedure-col').forEach(col => {
      const det = $('.procedure-more', col);
      if (det) det.open = isDesktop || col.classList.contains('is-recommended');
    });
  }
  function renderComparison() {
    const problem = D.problems.find(p => p.id === problemId);
    $$('[data-problem]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.problem === problemId)));
    $('#comparison-summary').textContent = problem.summary;
    const isDesktop = window.innerWidth > 860;
    $('#comparison-table').innerHTML = D.procedures.map((procedure, i) => {
      const isRec = procedure.id === problem.recommend;
      return `<article role="row" class="procedure-col ${isRec ? 'is-recommended' : ''}">
        <header role="rowheader">
          <span class="mono">${procedure.kind}</span>
          <h3>${procedure.name}</h3>
        </header>
        <div role="cell" class="procedure-status">${problem.statuses[i]}</div>
        <p role="cell" class="procedure-answer">${problem.answers[i]}</p>
        <details class="procedure-more" ${isDesktop || isRec ? 'open' : ''}>
          <summary class="procedure-more-toggle">Докладніше</summary>
          <p role="cell" class="procedure-limit"><span>ОБМЕЖЕННЯ</span>${procedure.limit}</p>
        </details>
        <div role="cell" class="procedure-price">${procedure.price}<span>${procedure.time}</span></div>
      </article>`;
    }).join('');
  }
  $$('[data-problem]').forEach(button => button.addEventListener('click', () => {
    problemId = button.dataset.problem;
    renderComparison();
  }));
  matchMedia('(min-width: 861px)').addEventListener('change', syncComparisonDetails);
  $('#book-procedure').addEventListener('click', () => {
    const problem = D.problems.find(p => p.id === problemId), procedure = D.procedures.find(p => p.id === problem.recommend);
    transferred = {
      service: procedure.id,
      text: `Задача: ${problem.name.toLowerCase()}. До обговорення: ${procedure.name.toLowerCase()}. Остаточний вибір — після огляду.`
    };
    showChoice();
    goToBooking();
  });
  renderComparison();

  // Tactile Before / After Paint Correction Slider (Pointer events + touch-action: pan-y + Keyboard)
  const baViewport = $('#ba-viewport');
  const baDivider = $('#ba-divider');
  const baBadgeBefore = $('#ba-badge-before');
  const baBadgeAfter = $('#ba-badge-after');
  let baPercent = 47;
  let baPointerId = null;

  function setBaPosition(pct) {
    baPercent = Math.max(0, Math.min(100, pct));
    const rounded = Math.round(baPercent);
    baViewport.style.setProperty('--ba-pos', baPercent.toFixed(2) + '%');
    baDivider.setAttribute('aria-valuenow', String(rounded));
    baDivider.setAttribute('aria-valuetext', `${rounded}% — до та після полірування`);
    baBadgeBefore.classList.toggle('is-muted', baPercent < 20);
    baBadgeAfter.classList.toggle('is-muted', baPercent > 80);
  }

  function updateBaFromClientX(clientX) {
    const rect = baViewport.getBoundingClientRect();
    if (!rect.width) return;
    setBaPosition(((clientX - rect.left) / rect.width) * 100);
  }

  if (baViewport && baDivider) {
    baViewport.addEventListener('pointerdown', event => {
      if (event.button && event.button !== 0) return;
      baPointerId = event.pointerId;
      updateBaFromClientX(event.clientX);
      if (event.pointerType === 'mouse' || event.target.closest('.ba-divider')) {
        try { baViewport.setPointerCapture(event.pointerId); } catch {}
      }
    });
    baViewport.addEventListener('pointermove', event => {
      if (baPointerId !== event.pointerId) return;
      updateBaFromClientX(event.clientX);
    });
    const releaseBa = event => {
      if (baPointerId !== event.pointerId) return;
      baPointerId = null;
      try {
        if (baViewport.hasPointerCapture(event.pointerId)) baViewport.releasePointerCapture(event.pointerId);
      } catch {}
    };
    baViewport.addEventListener('pointerup', releaseBa);
    baViewport.addEventListener('pointercancel', releaseBa);

    baDivider.addEventListener('keydown', event => {
      const step = event.shiftKey ? 10 : 5;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setBaPosition(baPercent - step);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setBaPosition(baPercent + step);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setBaPosition(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setBaPosition(100);
      }
    });
    setBaPosition(47);
  }

  // Asymmetric Gallery & Lightbox
  const galleryGrid = $('#gallery-grid');
  const filters = ['Усі', ...new Set(D.gallery.map(photo => photo.filter))];
  $('#gallery-filters').innerHTML = filters.map((filter, i) => `<button type="button" data-filter="${filter}" aria-pressed="${i === 0}">${filter}</button>`).join('');
  galleryGrid.innerHTML = D.gallery.map(photo => `<figure class="gallery-item" data-category="${photo.filter}"><button type="button" class="photo-button" data-photo="${photo.id}" aria-label="Збільшити: ${photo.title}"><img src="${photo.src}" decoding="async" width="1200" height="800" alt="${photo.alt}"><span class="zoom-icon" aria-hidden="true"><i class="arrow"></i></span></button><figcaption><h3>${photo.title}</h3><p>${photo.caption}</p></figcaption></figure>`).join('');
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    const activeFilter = button.dataset.filter;
    $$('[data-filter]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    let visibleCount = 0;
    $$('.gallery-item').forEach(item => {
      const show = activeFilter === 'Усі' || item.dataset.category === activeFilter;
      item.hidden = !show;
      if (show) visibleCount += 1;
    });
    galleryGrid.dataset.filtered = String(activeFilter !== 'Усі');
    galleryGrid.dataset.visibleCount = String(visibleCount);
  }));

  function handleDialogCleanup(dialog) {
    document.body.style.overflow = '';
    if (dialog.id === 'success-dialog') {
      $('#booking-form').reset();
      syncDateVisual();
      transferred = null;
      showChoice();
      clearErrors();
      $('#success-summary').textContent = '';
    }
    returnFocus?.focus({preventScroll: true});
  }

  function openDialog(dialog, trigger) {
    returnFocus = trigger;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    $('.dialog-close', dialog).focus();
  }

  $('#open-diagram-modal').addEventListener('click', () => {
    setDiagramZoom(100);
    openDialog($('#diagram-dialog'), $('#open-diagram-modal'));
  });
  $('#modal-done').addEventListener('click', () => {
    $('#diagram-dialog').close();
    handleDialogCleanup($('#diagram-dialog'));
  });

  $$('[data-photo]').forEach(button => button.addEventListener('click', () => {
    const photo = D.gallery.find(p => p.id === button.dataset.photo);
    activePhoto = photo;
    $('#dialog-image').src = photo.src;
    $('#dialog-image').alt = photo.alt;
    $('#photo-category').textContent = photo.caption;
    $('#photo-caption').textContent = photo.title;
    $('#photo-description').textContent = photo.description || '';
    openDialog($('#photo-dialog'), button);
  }));

  $('#photo-book-service').addEventListener('click', () => {
    if (!activePhoto) return;
    const serviceId = activePhoto.service || 'consult';
    const photoDialog = $('#photo-dialog');
    returnFocus = null;
    photoDialog.close();
    document.body.style.overflow = '';
    transferred = {
      service: serviceId,
      text: `Кейс із галереї: «${activePhoto.title}» (${activePhoto.filter.toLowerCase()}). Точний обсяг робіт узгоджуємо на огляді.`
    };
    showChoice();
    goToBooking();
  });

  $$('dialog').forEach(dialog => {
    $('.dialog-close', dialog).addEventListener('click', () => {
      dialog.close();
      handleDialogCleanup(dialog);
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
          dialog.close();
          handleDialogCleanup(dialog);
        }
      }
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.close();
        handleDialogCleanup(dialog);
      } else if (event.key === 'Tab') {
        const focusable = $$('button,a[href],input,select,textarea,[tabindex="0"]', dialog).filter(el => !el.disabled);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    dialog.addEventListener('close', () => handleDialogCleanup(dialog));
  });
  $('.dialog-done').addEventListener('click', () => {
    $('#success-dialog').close();
    handleDialogCleanup($('#success-dialog'));
  });

  function showChoice() {
    $('#booking-choice').hidden = !transferred;
    $('#choice-text').textContent = transferred?.text || '';
    if (transferred) {
      $('#service').value = transferred.service;
      clearFieldError('service');
    }
  }
  $('#clear-choice').addEventListener('click', () => {
    transferred = null;
    showChoice();
    $('#service').focus();
  });
  $('#service').addEventListener('change', () => {
    transferred = null;
    showChoice();
  });

  // Ukrainian date display (дд.мм.рррр) + All form state stays in memory (no storage/cookies/CRM)
  const dateInput = $('#date');
  const dateVisual = $('#date-visual');
  const todayKyiv = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  function syncDateVisual() {
    if (!dateVisual) return;
    const v = dateInput.value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      const [yyyy, mm, dd] = v.split('-');
      dateVisual.textContent = `${dd}.${mm}.${yyyy}`;
      dateVisual.classList.add('has-value');
    } else {
      dateVisual.textContent = 'дд.мм.рррр';
      dateVisual.classList.remove('has-value');
    }
  }
  dateInput.min = todayKyiv();
  dateInput.addEventListener('focus', () => { dateInput.min = todayKyiv(); });
  dateInput.addEventListener('click', () => {
    try {
      if (typeof dateInput.showPicker === 'function') dateInput.showPicker();
    } catch {}
  });
  dateInput.addEventListener('input', syncDateVisual);
  dateInput.addEventListener('change', syncDateVisual);
  $('#booking-form').addEventListener('reset', () => { setTimeout(syncDateVisual, 0); });
  syncDateVisual();

  const fieldIds = ['name', 'phone', 'car', 'service', 'date'];
  function setError(id, message) {
    const input = $('#' + id);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', id + '-error');
    $('#' + id + '-error').textContent = message;
  }
  function clearFieldError(id) {
    const input = $('#' + id);
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    $('#' + id + '-error').textContent = '';
  }
  function clearErrors() {
    fieldIds.forEach(clearFieldError);
  }
  fieldIds.forEach(id => $('#' + id).addEventListener('input', () => clearFieldError(id)));
  $('#booking-form').addEventListener('submit', event => {
    event.preventDefault();
    clearErrors();
    const name = $('#name').value.trim(), phone = $('#phone').value.trim(), car = $('#car').value.trim(), date = $('#date').value, service = $('#service').value;
    if (name.length < 2 || !/[\p{L}]/u.test(name)) setError('name', 'Вкажіть ім’я — щонайменше 2 символи.');
    const digits = phone.replace(/\D/g, '');
    if (!/^[+\d\s()\-]+$/.test(phone) || !(/^(?:0\d{9}|380\d{9})$/.test(digits))) setError('phone', 'Вкажіть український номер: 0 та 9 цифр або +380 та 9 цифр.');
    if (car.length < 2 || !/[\p{L}\d]/u.test(car)) setError('car', 'Вкажіть марку та модель автомобіля.');
    if (!service) setError('service', 'Оберіть послугу або перенесіть конфігурацію.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) setError('date', 'Оберіть бажану дату.');
    else if (date < todayKyiv()) setError('date', 'Минула дата недоступна. Оберіть сьогодні або пізніше.');
    const invalid = $('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      return;
    }
    const formattedDate = new Intl.DateTimeFormat('uk-UA', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Kyiv'}).format(new Date(date + 'T12:00:00+02:00'));
    const serviceName = $('#service').selectedOptions[0].textContent;
    $('#success-summary').textContent = `${name}, ${car}\nБажана дата: ${formattedDate}\n${transferred?.text || 'Послуга: ' + serviceName}`;
    openDialog($('#success-dialog'), $('.submit-button'));
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      $('#booking-form').reset();
      syncDateVisual();
      transferred = null;
      showChoice();
      clearErrors();
    }
  });
})();
