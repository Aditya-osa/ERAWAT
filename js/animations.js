/**
 * ANIMATIONS.JS — Consistent GSAP & ScrollTrigger motion system for Erawat Pharma.
 * Text elements: uniform fade-in-up (y: 40 -> 0, opacity: 0 -> 1, 0.85s, power3.out, staggered).
 * Strictly excludes homepage banners (#ez, .ez-*, #heroSlider, .hero-slide),
 * inner .page-banner, and Our Mission (#missionSection, .section--mission).
 */
(function () {
  "use strict";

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

    var EXCLUDED_ANCESTOR =
      "#ez, .hero-slider, .page-banner, #missionSection, .section--mission";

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

    function isExcluded(el) {
      if (!el || el.closest(EXCLUDED_ANCESTOR)) return true;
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
        if (!isExcluded(el)) set.add(el);
      });

      // Keep outermost matched node to prevent nested double-transforms
      var textEls = Array.from(set).filter(function (el) {
        var p = el.parentElement;
        while (p) {
          if (set.has(p)) return false;
          p = p.parentElement;
        }
        return true;
      });

      if (!textEls.length) return;

      // Remove conflicting data-aos on GSAP-owned text elements/parents
      textEls.forEach(function (el) {
        el.removeAttribute("data-aos");
        var aosParent = el.closest("[data-aos]");
        if (aosParent && !aosParent.closest(EXCLUDED_ANCESTOR)) {
          aosParent.removeAttribute("data-aos");
        }
      });

      gsap.set(textEls, { y: 40, opacity: 0 });

      ScrollTrigger.batch(textEls, {
        interval: 0.08,
        start: "top 88%",
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.07,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            overwrite: "auto",
          });
        },
      });
    }

    /* ----------------------------------------------------------------------
       2. IMAGE REVEALS, PARALLAX & COUNTERS (EXCLUDES BANNERS & MISSION)
       ---------------------------------------------------------------------- */
    function animateImageReveal(wrapEl, imgEl, isDesktop) {
      if (!wrapEl || wrapEl.closest(EXCLUDED_ANCESTOR)) return;

      gsap.fromTo(
        wrapEl,
        { opacity: 0, y: isDesktop ? 40 : 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: "power3.out",
          force3D: true,
          clearProps: "transform",
          scrollTrigger: {
            trigger: wrapEl,
            start: "top 86%",
            once: true,
          },
        }
      );

      if (imgEl) {
        gsap.fromTo(
          imgEl,
          { scale: 1.1 },
          {
            scale: 1,
            duration: 1.0,
            ease: "power3.out",
            force3D: true,
            scrollTrigger: {
              trigger: wrapEl,
              start: "top 86%",
              once: true,
            },
          }
        );

        if (isDesktop) {
          gsap.fromTo(
            imgEl,
            { yPercent: -3 },
            {
              yPercent: 3,
              ease: "none",
              force3D: true,
              scrollTrigger: {
                trigger: wrapEl,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8,
              },
            }
          );
        }
      }
    }

    function animateCountUp(el) {
      if (!el || el.dataset.animCounted === "1" || el.closest(EXCLUDED_ANCESTOR))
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

    var mm = gsap.matchMedia();
    mm.add(
      {
        isDesktop: "(min-width: 1024px)",
        isTabletOrMobile: "(max-width: 1023px)",
      },
      function (context) {
        var isDesktop = context.conditions.isDesktop;

        // Send Inquiry image
        var inqRight = document.querySelector("#getStartedSection .inquiry-split__right");
        if (inqRight) {
          inqRight.removeAttribute("data-aos");
          animateImageReveal(
            inqRight.querySelector(".inquiry-image-card") || inqRight,
            inqRight.querySelector(".inquiry-image-card__img"),
            isDesktop
          );
        }

        // Product tree badges (epl-products.html / product.html)
        document.querySelectorAll(".tree-card__badge-img").forEach(function (badge) {
          gsap.fromTo(
            badge,
            { scale: 0.85, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.7,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: badge.closest(".tree-card") || badge,
                start: "top 86%",
                once: true,
              },
            }
          );
        });

        // Manufacturing setup gallery parallax
        document.querySelectorAll(".gallery-tile").forEach(function (tile) {
          animateImageReveal(tile, tile.querySelector("img"), isDesktop);
        });

        // Split layout media
        document.querySelectorAll(".split-layout").forEach(function (split) {
          if (split.closest(EXCLUDED_ANCESTOR)) return;
          var media = split.querySelector(".split-layout__media, .cf-card");
          if (media) {
            animateImageReveal(media, media.querySelector("img"), isDesktop);
          }
        });

        // Stat counters
        document.querySelectorAll(".stat-strip__num").forEach(animateCountUp);

        // Footer visibility class fallback & full footer text rise (prevents mobile bottom-link stall)
        var footer = document.querySelector(".site-footer");
        if (footer) {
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
      }
    );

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
      function playScene(idx) {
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
            stagger: 0.08,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            overwrite: "auto",
          }
        );
      }

      // Scene 0 enters immediately on load
      playScene(0);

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

    initBannerTextRise();
    initGlobalTextRise();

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
