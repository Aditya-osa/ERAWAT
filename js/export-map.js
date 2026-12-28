/* ==========================================================================
   EXPORT-MAP.JS — Lightweight Animation & Interaction Controller
   for Erawat Pharma Limited's Halden-style dotted world map.
   ========================================================================== */
(function () {
  'use strict';

  var wrap = document.querySelector('[data-export-map]');
  if (!wrap) return;

  var breatheLand = Array.prototype.slice.call(
    wrap.querySelectorAll('[data-motion="animate-cell-breathe"]')
  );
  var glowLand = Array.prototype.slice.call(
    wrap.querySelectorAll('[data-motion="animate-cell-glow"]')
  );
  var breatheExport = Array.prototype.slice.call(
    wrap.querySelectorAll('[data-motion="animate-export-breathe"]')
  );
  var laneGroups = Array.prototype.slice.call(
    wrap.querySelectorAll('[data-motion="animate-lane-run"]')
  );
  var labels = Array.prototype.slice.call(
    wrap.querySelectorAll('.world-map_label')
  );
  var toggleBtn = document.getElementById('exportMapToggle');
  var detailBadge = document.getElementById('exportMapDetailBadge');
  var detailText = document.getElementById('exportMapDetailText');

  var prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var paused = prefersReduced;
  var lastTime = performance.now();
  var elapsed = 0;

  var REGION_INFO = {
    india: {
      badge: 'Origin Hub · Indore, India',
      text: 'WHO-cGMP cleanrooms exporting 12B+ empty hard Gelatin & HPMC capsules annually to 40+ countries.',
      origin: true,
      cardId: null
    },
    canada: {
      badge: 'Canada · North America',
      text: 'Consistent Gelatin & HPMC vegetarian capsule supply with full batch traceability and COA dossiers.',
      origin: false,
      cardId: 'region-americas'
    },
    usa: {
      badge: 'USA · North America',
      text: 'Supported by US FDA Type IV Drug Master File filings (DMF #018249 & #17515) and Kosher certification.',
      origin: false,
      cardId: 'region-americas'
    },
    mexico: {
      badge: 'Mexico · Latin America',
      text: 'Reliable high-speed filling performance for pharma and nutraceutical partners across North & Central America.',
      origin: false,
      cardId: 'region-americas'
    },
    'south-america': {
      badge: 'South America · LatAm',
      text: 'Export consignments to Argentina and LatAm partners with moisture-barrier sea and air freight packaging.',
      origin: false,
      cardId: 'region-americas'
    },
    europe: {
      badge: 'Europe · EU & UK',
      text: 'WHO-cGMP and ISO 9001 quality systems with TSE/BSE-free raw material declarations for regulated markets.',
      origin: false,
      cardId: 'region-europe'
    },
    'middle-east': {
      badge: 'Middle East & UAE · GCC',
      text: 'JUHF Halal-certified Gelatin and plant-based HPMC capsules aligned with MS 1500:2019 & GSO standards.',
      origin: false,
      cardId: 'region-gcc'
    },
    africa: {
      badge: 'Africa · Pan-African Reach',
      text: 'Multi-layer moisture-barrier liners preserve shell elasticity and locking integrity in humid corridors.',
      origin: false,
      cardId: 'region-africa'
    },
    asia: {
      badge: 'Asia · Central & SE Asia',
      text: 'Fast regional transit from Central India supporting hygroscopic botanicals and high-volume Rx filling.',
      origin: false,
      cardId: 'region-asia'
    },
    australia: {
      badge: 'Australia · Asia-Pacific',
      text: 'Audit-ready documentation packets and dependable sea/air freight schedules to Oceania.',
      origin: false,
      cardId: 'region-asia'
    }
  };

  function setPaused(nextPaused) {
    paused = nextPaused;
    wrap.setAttribute('data-paused', paused ? 'true' : 'false');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      var labelSpan = toggleBtn.querySelector('.export-map-toggle__text');
      if (labelSpan) labelSpan.textContent = paused ? 'Resume Motion' : 'Pause Motion';
    }
  }

  function updateDetail(regionKey, highlightCard) {
    var info = REGION_INFO[regionKey];
    if (!info) return;

    labels.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-region') === regionKey);
    });

    if (detailBadge) {
      detailBadge.textContent = info.badge;
      detailBadge.classList.toggle('world-map-detail__badge--origin', !!info.origin);
    }
    if (detailText) {
      detailText.textContent = info.text;
    }

    if (highlightCard) {
      document.querySelectorAll('.export-card.is-map-highlighted').forEach(function (c) {
        c.classList.remove('is-map-highlighted');
      });
      if (info.cardId) {
        var card = document.getElementById(info.cardId);
        if (card) {
          card.classList.add('is-map-highlighted');
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          window.setTimeout(function () {
            card.classList.remove('is-map-highlighted');
          }, 2600);
        }
      }
    }
  }

  // Bind label interactions
  labels.forEach(function (btn) {
    var key = btn.getAttribute('data-region');
    btn.addEventListener('mouseenter', function () {
      updateDetail(key, false);
    });
    btn.addEventListener('focus', function () {
      updateDetail(key, false);
    });
    btn.addEventListener('click', function () {
      updateDetail(key, true);
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      setPaused(!paused);
    });
  }

  // Stagger ping animations evenly across hub markers
  labels.forEach(function (btn, idx) {
    var ping = btn.querySelector('[data-motion="animate-hub-ping"]');
    if (ping) {
      ping.style.animationDelay = ((idx * 0.28) % 2.8).toFixed(2) + 's';
    }
  });

  // Pre-parse phases for zero-allocation RAF loop
  var breatheLandItems = breatheLand.map(function (el) {
    return { el: el, phase: parseFloat(el.getAttribute('data-phase') || '0') };
  });
  var glowLandItems = glowLand.map(function (el) {
    return { el: el, phase: parseFloat(el.getAttribute('data-phase') || '0') };
  });
  var breatheExportItems = breatheExport.map(function (el) {
    return { el: el, phase: parseFloat(el.getAttribute('data-phase') || '0') };
  });
  var laneItems = laneGroups.map(function (el) {
    return { el: el, phase: parseFloat(el.getAttribute('data-phase') || '0') };
  });

  function renderFrame(tSec) {
    var i, item, w, op;

    // 1. Base land subtle twinkle
    for (i = 0; i < breatheLandItems.length; i++) {
      item = breatheLandItems[i];
      w = Math.sin((tSec * 0.9 + item.phase * Math.PI * 2));
      op = w > 0.65 ? 0.35 + (1 - w) * 1.4 : 1;
      item.el.style.opacity = Math.max(0.28, Math.min(1, op)).toFixed(3);
    }

    // 2. Sparse land node orange shimmer
    for (i = 0; i < glowLandItems.length; i++) {
      item = glowLandItems[i];
      w = Math.sin((tSec * 0.7 + item.phase * Math.PI * 2));
      item.el.style.fill = w > 0.88 ? '#fDBA74' : '#d4d4d8';
    }

    // 3. Export markets gentle warm breathing
    for (i = 0; i < breatheExportItems.length; i++) {
      item = breatheExportItems[i];
      w = 0.5 + 0.5 * Math.sin((tSec * 1.35 + item.phase * Math.PI * 2));
      item.el.style.opacity = (0.72 + w * 0.28).toFixed(3);
    }

    // 4. Sweeping trade lanes radiating from India
    var wave = (tSec * 0.38) % 1;
    for (i = 0; i < laneItems.length; i++) {
      item = laneItems[i];
      var dist = (wave - item.phase + 1) % 1;
      // Sharp bright head with soft trailing comet tail
      if (dist < 0.28) {
        op = 1 - (dist / 0.28) * 0.84;
      } else {
        op = 0.16;
      }
      item.el.style.opacity = op.toFixed(3);
    }
  }

  function tick(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (!paused) {
      elapsed += dt;
      renderFrame(elapsed);
    }
    window.requestAnimationFrame(tick);
  }

  // Initial state
  setPaused(prefersReduced);
  renderFrame(0.35);
  if (!prefersReduced) {
    window.requestAnimationFrame(tick);
  }
})();
