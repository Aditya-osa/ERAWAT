/**
 * ANIMATIONS.JS — Consistent GSAP & ScrollTrigger motion system for Erawat Pharma.
 * - Text elements: fade-in-up (y: 40 -> 0, opacity: 0 -> 1, 0.85s, power3.out, staggered).
 * - Images (Halyard /customers style): zoom-out reveal (scale: 1.16 -> 1, 1.2s, delay: 0.2s, power3.out, start: "top 95%").
 * - Cards & Grids: featured (y: 56, 1.1s), grids (y: 48, 1s), cards (y: 44, 0.8s, stagger: 0.09).
 * - Header text hover: smooth font-weight transition (400 -> 600) with zero layout shift via data-nav-label reservation.
 * Excludes homepage banner image/3D (#ez), .hero-slider, and Our Mission (#missionSection, .section--mission).
 */
(function () {
  "use strict";

  // Reserve bold width on header/nav text so hover font-weight never shifts layout
  function initHeaderNavLabels() {
    document
      .querySelectorAll(
        ".site-header .nav__link, .site-topbar__link, .site-topbar__social-text"
      )
      .forEach(function (el) {
        var label = el.textContent.trim();
        if (label && !el.hasAttribute("data-nav-label")) {
          el.setAttribute("data-nav-label", label);
        }
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHeaderNavLabels);
  } else {
    initHeaderNavLabels();
  }

  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  function initAnimations() {
    if (!(window.gsap && window.ScrollTrigger)) return;

    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    if (document.documentElement.dataset.erawatAnimInit === "1") return;
    document.documentElement.dataset.erawatAnimInit = "1";

    var EXCLUDED_TEXT_ANCESTOR =
      "#ez, .hero-slider, .page-banner, #missionSection, .section--mission, .tree-space-bay, .tree-bay-panel, .tree-specs-dock";
    var EXCLUDED_MEDIA_ANCESTOR =
      "#ez, .hero-slider, #missionSection, .section--mission";

    // Elements already animated frame-by-frame by inline rAF scripts on index.html
    var RAF_DRIVEN_IDS = {
      "ew-chip": true,
      manufacturingHeading: true,
      "ww-chip": true,
      nextStepsHeading: true,
      "ww-btn-wrap": true,
      "pv-chip": true,
      facilityVideoHeading: true,
    };

    function isTextExcluded(el) {
      if (!el || el.closest(EXCLUDED_TEXT_ANCESTOR)) return true;
      if (el.hasAttribute("data-line-reveal") || el.closest("[data-line-reveal]")) return true;
      if (el.closest(".faq-item--extra, .faq-panel")) return true;
      if (el.id && RAF_DRIVEN_IDS[el.id]) return true;
      if (el.closest("#ww-btn-wrap")) return true;
      if (
        el.classList.contains("sr-only") ||
        el.classList.contains("is-hidden") ||
        el.getAttribute("aria-hidden") === "true"
      ) {
        return true;
      }
      return false;
    }

    /* ----------------------------------------------------------------------
       0. HOMEPAGE BANNER TEXT RISE (#ez .ez-t children on scene activation)
       ---------------------------------------------------------------------- */
    function initBannerTextRise() {
      var ez = document.getElementById("ez");
      if (!ez) return;
      var scenes = Array.prototype.slice.call(ez.querySelectorAll(".ez-t"));
      var dotsWrap = document.getElementById("ez-dots");
      if (!scenes.length) return;

      var lastPlayed = -1;
      function playScene(idx, delay) {
        if (idx === lastPlayed || !scenes[idx]) return;
        lastPlayed = idx;
        var kids = scenes[idx].querySelectorAll(
          ".section-tag, h1, h2, p, .ez-btn"
        );
        if (!kids.length) return;
        gsap.fromTo(
          kids,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            delay: delay || 0,
            stagger: 0.08,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            overwrite: "auto",
          }
        );
      }

      var firstKids = scenes[0].querySelectorAll(
        ".section-tag, h1, h2, p, .ez-btn"
      );
      if (firstKids.length) {
        gsap.set(firstKids, { y: 40, opacity: 0 });
      }
      whenLoaderClears(function (waited) {
        playScene(0, waited ? 0.15 : 0);
      });

      if (dotsWrap && typeof MutationObserver !== "undefined") {
        var obs = new MutationObserver(function () {
          var dots = dotsWrap.children;
          for (var i = 0; i < dots.length; i++) {
            if (dots[i].classList.contains("on")) {
              playScene(i);
              break;
            }
          }
        });
        obs.observe(dotsWrap, {
          subtree: true,
          attributes: true,
          attributeFilter: ["class"],
        });
      }
    }

    function whenLoaderClears(cb) {
      var loader = document.getElementById("pageLoader");
      if (!loader || loader.classList.contains("is-hidden")) {
        cb(false);
        return;
      }
      var called = false;
      var obs = new MutationObserver(function () {
        if (!called && loader.classList.contains("is-hidden")) {
          called = true;
          obs.disconnect();
          cb(true);
        }
      });
      obs.observe(loader, { attributes: true, attributeFilter: ["class"] });
    }

    /* ----------------------------------------------------------------------
       0b. INNER PAGE BANNER TEXT RISE (matches global fade-in-up after loader)
       ---------------------------------------------------------------------- */
    function initPageBannerRise() {
      var banner = document.querySelector(".page-banner");
      if (!banner) return;
      var els = banner.querySelectorAll(
        ".page-banner__title, .page-banner__desc, .page-banner__cta"
      );
      if (!els.length) return;

      els.forEach(function (el) {
        el.removeAttribute("data-aos");
        var aosParent = el.closest("[data-aos]");
        if (aosParent && banner.contains(aosParent)) {
          aosParent.removeAttribute("data-aos");
        }
      });

      gsap.set(els, { y: 40, opacity: 0 });

      whenLoaderClears(function (waited) {
        gsap.to(els, {
          y: 0,
          opacity: 1,
          duration: 0.85,
          delay: waited ? 0.15 : 0,
          stagger: 0.08,
          ease: "power3.out",
          force3D: true,
          clearProps: "transform",
          overwrite: "auto",
        });
      });
    }

    /* ----------------------------------------------------------------------
       0c. LINE-BY-LINE MASKED RISE REVEAL ([data-line-reveal])
       ---------------------------------------------------------------------- */
    function initLineReveal() {
      var headings = gsap.utils.toArray("[data-line-reveal]");
      if (!headings.length) return;

      function splitAndAnimate(el) {
        if (el.dataset.lineRevealInit === "1") return;
        el.dataset.lineRevealInit = "1";
        el.removeAttribute("data-aos");
        var aosParent = el.closest("[data-aos]");
        if (aosParent && !aosParent.closest(EXCLUDED_TEXT_ANCESTOR)) {
          aosParent.removeAttribute("data-aos");
        }

        // Wrap words while preserving inline styles (e.g. orange accent <span>)
        var words = [];
        function collectWords(node, parentStyle) {
          Array.prototype.slice.call(node.childNodes).forEach(function (child) {
            if (child.nodeType === 3) {
              var parts = child.nodeValue.split(/(\s+)/);
              var frag = document.createDocumentFragment();
              parts.forEach(function (p) {
                if (!p) return;
                if (/^\s+$/.test(p)) {
                  frag.appendChild(document.createTextNode(p));
                } else {
                  var w = document.createElement("span");
                  w.className = "line-reveal-word";
                  w.textContent = p;
                  w.style.display = "inline-block";
                  if (parentStyle) w.setAttribute("style", w.getAttribute("style") + "; " + parentStyle);
                  words.push(w);
                  frag.appendChild(w);
                }
              });
              node.replaceChild(frag, child);
            } else if (child.nodeType === 1) {
              collectWords(child, child.getAttribute("style") || parentStyle || "");
            }
          });
        }

        collectWords(el, "");
        if (!words.length) return;

        // Group words into visual lines using rendered top position
        var lines = [];
        var currentLine = [];
        var currentTop = null;
        words.forEach(function (w) {
          var top = Math.round(w.getBoundingClientRect().top);
          if (currentTop === null || Math.abs(top - currentTop) <= 6) {
            currentLine.push(w);
            if (currentTop === null) currentTop = top;
          } else {
            lines.push(currentLine);
            currentLine = [w];
            currentTop = top;
          }
        });
        if (currentLine.length) lines.push(currentLine);

        // Rebuild element with overflow-hidden line masks
        var lineInners = [];
        el.innerHTML = "";
        lines.forEach(function (lineWords) {
          var mask = document.createElement("span");
          mask.className = "line-reveal-mask";
          mask.style.display = "block";
          mask.style.overflow = "hidden";
          mask.style.paddingBottom = "0.08em";
          mask.style.marginBottom = "-0.08em";

          var inner = document.createElement("span");
          inner.className = "line-reveal-inner";
          inner.style.display = "block";
          inner.style.willChange = "transform, opacity";

          lineWords.forEach(function (w, idx) {
            inner.appendChild(w);
            if (idx < lineWords.length - 1) {
              inner.appendChild(document.createTextNode(" "));
            }
          });

          mask.appendChild(inner);
          el.appendChild(mask);
          lineInners.push(inner);
        });

        gsap.set(lineInners, { yPercent: 110, opacity: 0 });

        function play(waited) {
          gsap.to(lineInners, {
            yPercent: 0,
            opacity: 1,
            duration: 0.75,
            delay: waited ? 0.15 : 0,
            stagger: 0.14,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform,willChange",
            overwrite: "auto",
          });
        }

        ScrollTrigger.create({
          trigger: el,
          start: "top 88%",
          once: true,
          onEnter: function () {
            whenLoaderClears(play);
          },
        });
      }

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          headings.forEach(splitAndAnimate);
          ScrollTrigger.refresh();
        });
      } else {
        headings.forEach(splitAndAnimate);
      }
    }

    /* ----------------------------------------------------------------------
       1. GLOBAL FADE-IN-UP TEXT REVEAL (y: 40 -> 0, opacity: 0 -> 1, 0.85s)
       ---------------------------------------------------------------------- */
    function initGlobalTextRise() {
      var selector = [
        "main h1",
        "main h2",
        "main h3",
        "main h4",
        "main h5",
        "main .section-heading",
        "main .mfg-header__heading",
        "main .facility-video__heading",
        "main .inquiry-heading",
        "main .split-layout__heading",
        "main .co-overview__heading",
        "main .mfg-setup-heading",
        "main .join-us-title",
        "main .cta-about__heading",
        "main p",
        "main li",
        "main .section-tag",
        "main .mfg-card__category",
        "main .mfg-card__readmore",
        "main .ww-feat",
        "main .mfg-setup-stat__label",
        "main .exp-stat",
        "main .co-overview__feature",
        "main .co-overview__stat",
        "main .cert-card__badge",
        "main .cert-card__valid",
        "main .phil-card__sub",
        "main .stat-strip__item",
        "main .field-line__label",
        "main .cc-info__item",
        "main .btn-black-pill",
        "main .btn-gradient-pill",
        "main .btn-outline-white",
        "main .btn-solid-pill",
        "main .btn-editorial-send",
        "main .cert-card__btn",
        "main .faq-item:not(.faq-item--extra)",
      ].join(", ");

      var raw = gsap.utils.toArray(selector);
      var set = new Set();
      raw.forEach(function (el) {
        if (!isTextExcluded(el)) set.add(el);
      });

      var textEls = Array.from(set).filter(function (el) {
        var p = el.parentElement;
        while (p) {
          if (set.has(p)) return false;
          p = p.parentElement;
        }
        return true;
      });

      if (!textEls.length) return;

      textEls.forEach(function (el) {
        el.removeAttribute("data-aos");
        var aosParent = el.closest("[data-aos]");
        if (aosParent && !aosParent.closest(EXCLUDED_TEXT_ANCESTOR)) {
          aosParent.removeAttribute("data-aos");
        }
      });

      gsap.set(textEls, { y: 40, opacity: 0 });

      ScrollTrigger.batch(textEls, {
        interval: 0.08,
        start: "top 88%",
        once: true,
        onEnter: function (batch) {
          function play(waited) {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.85,
              delay: waited ? 0.15 : 0,
              stagger: 0.07,
              ease: "power3.out",
              force3D: true,
              clearProps: "transform",
              overwrite: "auto",
            });
          }
          whenLoaderClears(play);
        },
      });
    }

    /* ----------------------------------------------------------------------
       2. IMAGE ZOOM-OUT REVEAL (Halyard /customers style: scale 1.16 -> 1)
       ---------------------------------------------------------------------- */
    function initImageZoomReveals() {
      var imgs = gsap.utils.toArray("main img, footer.site-footer img");
      imgs.forEach(function (img) {
        if (!img || img.closest(EXCLUDED_MEDIA_ANCESTOR)) return;
        if (img.id === "pv-img") return; // driven by facilityVideoSection rAF
        if (img.closest(".site-header")) return;
        if (img.dataset.animImgInit === "1") return;
        var src = (img.getAttribute("src") || "").toLowerCase();
        if (src.endsWith(".svg")) return;

        img.dataset.animImgInit = "1";
        var wrapper = img.parentElement;
        if (!wrapper) return;

        // Clip zoom inside wrapper without changing layout dimensions
        if (getComputedStyle(wrapper).overflow === "visible") {
          wrapper.style.overflow = "hidden";
        }
        // Preserve logos/badges contain framing; cover for photos & banners
        if (
          !img.classList.contains("brand__logo") &&
          !img.classList.contains("tree-card__badge-img") &&
          getComputedStyle(img).objectFit === "fill"
        ) {
          img.style.objectFit = "cover";
        }

        gsap.fromTo(
          img,
          { scale: 1.16 },
          {
            scale: 1,
            duration: 1.2,
            delay: 0.2,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            scrollTrigger: {
              trigger: wrapper,
              start: "top 95%",
              toggleActions: "play none none none",
              once: true,
            },
          }
        );
      });
    }

    /* ----------------------------------------------------------------------
       3. FEATURED CARDS, GRIDS & CARD STAGGER (Halyard /customers style)
       ---------------------------------------------------------------------- */
    function initCardsAndGrids() {
      // Featured panels: y: 56 -> 0, opacity 0 -> 1, 1.1s
      gsap.utils
        .toArray(".join-us-card, .cf-card, .lwh-card, .inquiry-image-card")
        .forEach(function (card) {
          if (card.closest(EXCLUDED_MEDIA_ANCESTOR)) return;
          card.removeAttribute("data-aos");
          gsap.fromTo(
            card,
            { y: 56, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 1.1,
              ease: "power3.out",
              force3D: true,
              clearProps: "transform",
              scrollTrigger: {
                trigger: card,
                start: "top 95%",
                toggleActions: "play none none none",
                once: true,
              },
            }
          );
        });

      // Grid containers: y: 48 -> 0, opacity 0 -> 1, 1.0s
      gsap.utils
        .toArray(
          ".gallery-grid, .cert-grid, .why-points-grid, .tree-cards-triad, .phil-capsules, .mfg-setup-stats, .stat-strip"
        )
        .forEach(function (grid) {
          if (grid.closest(EXCLUDED_MEDIA_ANCESTOR)) return;
          grid.removeAttribute("data-aos");
          gsap.fromTo(
            grid,
            { y: 48, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 1.0,
              ease: "power3.out",
              force3D: true,
              clearProps: "transform",
              scrollTrigger: {
                trigger: grid,
                start: "top 90%",
                toggleActions: "play none none none",
                once: true,
              },
            }
          );
        });

      // Individual cards inside grids: y: 44 -> 0, opacity 0 -> 1, 0.8s, stagger: 0.09
      [
        ".cert-grid .cert-card",
        ".tree-cards-triad .tree-card",
        ".phil-capsules .phil-card",
        ".gallery-grid .gallery-tile",
        ".why-points-grid > *",
      ].forEach(function (sel) {
        var cards = gsap.utils.toArray(sel).filter(function (c) {
          return !c.closest(EXCLUDED_MEDIA_ANCESTOR);
        });
        if (!cards.length) return;
        var parentGrid = cards[0].parentElement;
        gsap.fromTo(
          cards,
          { y: 44, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: { each: 0.09 },
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            scrollTrigger: {
              trigger: parentGrid || cards[0],
              start: "top 90%",
              toggleActions: "play none none none",
              once: true,
            },
          }
        );
      });
    }

    /* ----------------------------------------------------------------------
       5. NUMERIC COUNTERS & FOOTER
       ---------------------------------------------------------------------- */
    function animateCountUp(el) {
      if (
        !el ||
        el.dataset.animCounted === "1" ||
        el.closest(EXCLUDED_MEDIA_ANCESTOR)
      )
        return;
      var raw = el.textContent.trim();
      var match = raw.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
      if (!match) return;
      el.dataset.animCounted = "1";

      var prefix = match[1];
      var target = parseFloat(match[2]);
      var suffix = match[3];
      var isFloat = match[2].indexOf(".") !== -1;
      var obj = { val: 0 };

      gsap.to(obj, {
        val: target,
        duration: 1.6,
        ease: "power2.out",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          once: true,
        },
        onUpdate: function () {
          el.textContent =
            prefix +
            (isFloat ? obj.val.toFixed(1) : Math.round(obj.val)) +
            suffix;
        },
      });
    }

    function initFooter() {
      var footer = document.querySelector(".site-footer");
      if (!footer) return;
      footer.classList.add("is-in");
      var footerEls = footer.querySelectorAll(
        ".footer__heading, .footer__desc, .footer__badge-item, .footer__link, .footer__address-line, .footer__bottom p"
      );
      if (footerEls.length) {
        gsap.fromTo(
          footerEls,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.035,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            scrollTrigger: {
              trigger: footer,
              start: "top 95%",
              once: true,
            },
          }
        );
      }
    }

    initBannerTextRise();
    initPageBannerRise();
    initLineReveal();
    initGlobalTextRise();
    initImageZoomReveals();
    initCardsAndGrids();
    document.querySelectorAll(".stat-strip__num").forEach(animateCountUp);
    initFooter();

    window.addEventListener(
      "load",
      function () {
        ScrollTrigger.refresh();
      },
      { once: true }
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAnimations);
  } else {
    initAnimations();
  }
})();
