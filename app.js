/* app.js — Interactive Estimator, Service Tabs, Scroll-Aware Header & Form */
(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  /* 1. Sticky Scroll-Aware Header */
  const header = document.querySelector('[data-header]');
  let lastY = window.scrollY;

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (!header) return;
      header.classList.toggle('is-scrolled', y > 16);
      if (y > 160 && y > lastY + 6) {
        header.classList.add('is-hidden');
      } else if (y < lastY - 6 || y <= 80) {
        header.classList.remove('is-hidden');
      }
      lastY = y;
    },
    { passive: true }
  );

  /* 2. Mobile Drawer */
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const drawer = document.querySelector('[data-mobile-drawer]');

  if (menuBtn && drawer) {
    const closeDrawer = () => {
      drawer.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Open menu');
    };

    menuBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });

    drawer.querySelectorAll('[data-drawer-link]').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });
  }

  /* 3. Commercial / Residential Service Switcher */
  const serviceTabs = document.querySelectorAll('[data-service-tab]');
  const servicePanels = document.querySelectorAll('[data-service-panel]');

  serviceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-service-tab');
      serviceTabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      servicePanels.forEach((panel) => {
        panel.hidden = panel.getAttribute('data-service-panel') !== target;
      });
    });
  });

  /* 4. Instant Estimate Calculator */
  const state = {
    type: 'office',
    sqft: 1800,
    freq: 'weekly',
    addons: new Map(),
  };

  const TYPE_CONFIG = {
    office: {
      label: 'Commercial Office',
      selectValue: 'Commercial Office Eco-Cleaning',
      base: 110,
      perSqft: 0.088,
    },
    retail: {
      label: 'Studio / Retail',
      selectValue: 'Studio / Retail Eco-Cleaning',
      base: 120,
      perSqft: 0.095,
    },
    apartment: {
      label: 'Residential Home',
      selectValue: 'Residential Home Eco-Cleaning',
      base: 105,
      perSqft: 0.09,
    },
    deep: {
      label: 'Move-In / Deep Clean',
      selectValue: 'Move-In / Deep Clean Reset',
      base: 165,
      perSqft: 0.145,
    },
  };

  const FREQ_CONFIG = {
    multi: { label: '3x / week service · 20% recurring savings applied', multiplier: 0.8 },
    weekly: { label: 'Weekly service · 15% recurring savings applied', multiplier: 0.85 },
    biweekly: { label: 'Bi-weekly service · 10% recurring savings applied', multiplier: 0.9 },
    onetime: { label: 'One-time eco-cleaning visit', multiplier: 1.0 },
  };

  const sqftSlider = document.querySelector('[data-sqft-slider]');
  const sqftOutput = document.querySelector('[data-sqft-output]');
  const rangeOutput = document.querySelector('[data-estimate-range]');
  const cadenceOutput = document.querySelector('[data-estimate-cadence]');
  const summaryType = document.querySelector('[data-summary-type]');
  const summarySqft = document.querySelector('[data-summary-sqft]');
  const summaryAddons = document.querySelector('[data-summary-addons]');

  const formatMoney = (n) => '$' + Math.round(n / 5) * 5;

  const updateEstimate = () => {
    const cfg = TYPE_CONFIG[state.type];
    const fcfg = FREQ_CONFIG[state.freq];
    let addonTotal = 0;
    const addonLabels = [];

    state.addons.forEach((info) => {
      addonTotal += info.price;
      addonLabels.push(info.label);
    });

    const raw = (cfg.base + state.sqft * cfg.perSqft) * fcfg.multiplier + addonTotal;
    const low = formatMoney(raw * 0.92);
    const high = formatMoney(raw * 1.1);
    const sqftText = state.sqft.toLocaleString('en-US') + ' sq ft';

    if (sqftOutput) sqftOutput.textContent = sqftText;
    if (rangeOutput) rangeOutput.textContent = `${low} – ${high}`;
    if (cadenceOutput) cadenceOutput.textContent = fcfg.label;
    if (summaryType) summaryType.textContent = cfg.label;
    if (summarySqft) summarySqft.textContent = sqftText;
    if (summaryAddons) {
      summaryAddons.textContent = addonLabels.length ? addonLabels.join(', ') : 'None selected';
    }
  };

  document.querySelectorAll('[data-calc-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.type = btn.getAttribute('data-calc-type');
      document.querySelectorAll('[data-calc-type]').forEach((b) => b.classList.toggle('is-active', b === btn));
      updateEstimate();
    });
  });

  document.querySelectorAll('[data-calc-freq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.freq = btn.getAttribute('data-calc-freq');
      document.querySelectorAll('[data-calc-freq]').forEach((b) => b.classList.toggle('is-active', b === btn));
      updateEstimate();
    });
  });

  if (sqftSlider) {
    sqftSlider.addEventListener('input', () => {
      state.sqft = Number(sqftSlider.value);
      updateEstimate();
    });
  }

  document.querySelectorAll('[data-addon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-addon');
      const price = Number(btn.getAttribute('data-price'));
      const label = btn.querySelector('span')?.textContent?.trim() || key;
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', String(!pressed));
      if (!pressed) {
        state.addons.set(key, { price, label });
      } else {
        state.addons.delete(key);
      }
      updateEstimate();
    });
  });

  /* Lock In Estimate -> Pre-fill Walkthrough Form */
  const applyBtn = document.querySelector('[data-apply-estimate]');
  const serviceSelect = document.getElementById('client-service');
  const notesField = document.getElementById('client-notes');

  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      const cfg = TYPE_CONFIG[state.type];
      if (serviceSelect) serviceSelect.value = cfg.selectValue;
      if (notesField) {
        const addonList = Array.from(state.addons.values()).map((a) => a.label);
        const summary = [
          `Instant Estimate: ${rangeOutput?.textContent || ''}`,
          `Space: ${cfg.label} (~${state.sqft.toLocaleString('en-US')} sq ft)`,
          `Cadence: ${FREQ_CONFIG[state.freq].label.split(' · ')[0]}`,
          addonList.length ? `Add-ons: ${addonList.join(', ')}` : null,
        ]
          .filter(Boolean)
          .join(' | ');
        notesField.value = summary + '\n\nPreferred walkthrough day/time: ';
      }
    });
  }

  updateEstimate();

  /* 5. Quote Form Handling (In-Page Confirmation) */
  const form = document.getElementById('quote-form');
  const confirmation = document.getElementById('form-confirmation');
  const confirmMessage = document.querySelector('[data-confirm-message]');
  const resetBtn = document.querySelector('[data-reset-form]');

  if (form && confirmation) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const name = document.getElementById('client-name')?.value?.trim() || 'there';
      const neighborhood = document.getElementById('client-neighborhood')?.value?.trim() || 'New York';
      const service = serviceSelect?.value || 'eco-cleaning';

      if (confirmMessage) {
        confirmMessage.textContent = `Thank you, ${name}. We have logged your ${service} inquiry for ${neighborhood} and will follow up within one business day to confirm your walkthrough.`;
      }
      form.hidden = true;
      confirmation.classList.add('is-visible');
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        form.hidden = false;
        confirmation.classList.remove('is-visible');
      });
    }
  }

  /* 6. Gentle Scroll Reveal (opacity only) */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }
})();
