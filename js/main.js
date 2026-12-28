/**
 * MAIN.JS — Interactive controls for Erawat Pharma Limited
 * Handles mobile navigation, form validation, page loader, and sticky header.
 * No inline CSS manipulation: toggles classes and ARIA attributes only.
 */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. MOBILE NAVIGATION TOGGLE
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const toggleBtn = document.getElementById("navToggle");
    const nav = document.getElementById("siteNav");
    if (!toggleBtn || !nav) return;

    function setOpen(isOpen) {
      nav.classList.toggle("is-open", isOpen);
      toggleBtn.classList.toggle("is-open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    }

    toggleBtn.addEventListener("click", function () {
      const expanded = toggleBtn.getAttribute("aria-expanded") === "true";
      setOpen(!expanded);
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggleBtn.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     1b. SHARED FORM VALIDATION HELPERS
     ------------------------------------------------------------------------ */
  function getFieldErrorEl(input) {
    if (input.id) {
      const byId = document.getElementById(input.id + "Error");
      if (byId) return byId;
    }
    const container = input.closest(".field-line") || input.parentElement;
    if (!container) return null;
    let err = container.querySelector(".field__error");
    if (!err) {
      err = document.createElement("span");
      err.className = "field__error";
      err.setAttribute("aria-live", "polite");
      container.appendChild(err);
    }
    return err;
  }

  function setFieldValidity(input, isValid, message) {
    input.classList.toggle("is-invalid", !isValid);
    input.setAttribute("aria-invalid", String(!isValid));
    const errorEl = getFieldErrorEl(input);
    if (errorEl) {
      errorEl.textContent = isValid ? "" : message;
    }
  }

  function validateFormInput(input) {
    if (input.type === "checkbox") {
      const ok = !input.hasAttribute("required") || input.checked;
      setFieldValidity(input, ok, "This field is required.");
      return ok;
    }
    const value = input.value.trim();
    if (input.hasAttribute("required") && !value) {
      setFieldValidity(input, false, "This field is required.");
      return false;
    }
    if (value && input.type === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        setFieldValidity(input, false, "Enter a valid email address.");
        return false;
      }
    }
    if (value && input.type === "tel") {
      const digitsOnly = value.replace(/\D/g, "");
      if (digitsOnly.length !== 10) {
        setFieldValidity(
          input,
          false,
          "Enter a valid 10-digit contact number.",
        );
        return false;
      }
    }
    setFieldValidity(input, true, "");
    return true;
  }

  function bindBlurValidation(form) {
    form.querySelectorAll("input, textarea, select").forEach(function (inp) {
      if (
        inp.type === "hidden" ||
        inp.type === "checkbox" ||
        inp.type === "radio" ||
        inp.type === "file"
      )
        return;
      inp.addEventListener("blur", function () {
        validateFormInput(inp);
      });
    });
  }

  function validateFormFields(form) {
    let allValid = true;
    let firstInvalid = null;
    form
      .querySelectorAll(
        "input[required], textarea[required], select[required], input[type='email'], input[type='tel']",
      )
      .forEach(function (inp) {
        if (inp.type === "hidden" || inp.type === "file") return;
        if (!validateFormInput(inp)) {
          allValid = false;
          if (!firstInvalid) firstInvalid = inp;
        }
      });
    return { allValid: allValid, firstInvalid: firstInvalid };
  }

  /* ------------------------------------------------------------------------
     2. INQUIRY FORM VALIDATION + SHARED PHP SUBMIT HELPER
     ------------------------------------------------------------------------ */
  function submitFormToPhp(form, formType, callbacks) {
    const fd = new FormData(form);
    fd.set("form_type", formType || "Website Inquiry");

    // Combine multi-checkbox groups (gelatin_size / hpmc_size) into comma-separated strings
    ["gelatin_size", "hpmc_size"].forEach(function (name) {
      const vals = fd.getAll(name).filter(Boolean);
      if (vals.length) {
        fd.delete(name);
        fd.set(name + "s", vals.join(", "));
      }
    });

    const submitBtn = form.querySelector('button[type="submit"]');
    const origDisabled = submitBtn ? submitBtn.disabled : false;
    if (submitBtn) submitBtn.disabled = true;

    fetch("send-mail.php", {
      method: "POST",
      body: fd,
      headers: { "X-Requested-With": "XMLHttpRequest" },
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return { ok: false, error: "Server error. Please try again." };
          })
          .then(function (data) {
            return { status: res.status, data: data };
          });
      })
      .then(function (result) {
        if (submitBtn) submitBtn.disabled = origDisabled;
        if (result.data && result.data.ok) {
          if (callbacks && typeof callbacks.onSuccess === "function") {
            callbacks.onSuccess(result.data);
          } else {
            window.location.href = result.data.redirect || "thank-you.html";
          }
        } else {
          const msg =
            (result.data && result.data.error) ||
            "Your message could not be sent. Please try again.";
          if (callbacks && typeof callbacks.onError === "function") {
            callbacks.onError(msg);
          } else {
            alert(msg);
          }
        }
      })
      .catch(function () {
        if (submitBtn) submitBtn.disabled = origDisabled;
        const msg =
          "Could not reach the server. Please check your connection and try again.";
        if (callbacks && typeof callbacks.onError === "function") {
          callbacks.onError(msg);
        } else {
          alert(msg);
        }
      });
  }

  function initInquiryForm() {
    const form = document.getElementById("inquiryForm");
    const statusBox = document.getElementById("formStatus");
    if (!form || !statusBox) return;

    const recaptchaWidget = document.getElementById("recaptchaWidget");
    const recaptchaCheck = document.getElementById("recaptchaCheck");

    if (recaptchaWidget && recaptchaCheck) {
      recaptchaWidget.addEventListener("click", function (e) {
        if (e.target !== recaptchaCheck && !e.target.closest("label")) {
          recaptchaCheck.checked = !recaptchaCheck.checked;
        }
      });
    }

    bindBlurValidation(form);

    const interestLine = form.querySelector(".interest-area-line");
    function validateInterestArea() {
      if (!interestLine || !interestLine.querySelector(".required-star"))
        return true;
      const checked =
        interestLine.querySelectorAll("input[type='checkbox']:checked").length >
        0;
      let err = interestLine.querySelector(".field__error");
      if (!err) {
        err = document.createElement("span");
        err.className = "field__error";
        err.setAttribute("aria-live", "polite");
        interestLine.appendChild(err);
      }
      err.textContent = checked ? "" : "Select at least one capsule size.";
      return checked;
    }

    if (interestLine) {
      interestLine
        .querySelectorAll("input[type='checkbox']")
        .forEach(function (cb) {
          cb.addEventListener("change", validateInterestArea);
        });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const res = validateFormFields(form);
      const interestOk = validateInterestArea();
      const recaptchaOk = !recaptchaCheck || recaptchaCheck.checked;
      if (recaptchaCheck && !recaptchaOk) {
        setFieldValidity(
          recaptchaCheck,
          false,
          "Please confirm you are not a robot.",
        );
      } else if (recaptchaCheck) {
        setFieldValidity(recaptchaCheck, true, "");
      }

      if (!res.allValid || !interestOk || !recaptchaOk) {
        statusBox.classList.add("is-hidden");
        if (res.firstInvalid) {
          res.firstInvalid.focus();
        }
        return;
      }

      submitFormToPhp(form, "Website Inquiry", {
        onSuccess: function (data) {
          statusBox.className = "form-status form-status--success";
          statusBox.textContent =
            "Thank you! Your inquiry has been sent to Erawat Pharma Limited. Redirecting...";
          statusBox.classList.remove("is-hidden");
          form.reset();
          window.location.href = data.redirect || "thank-you.html";
        },
        onError: function (msg) {
          statusBox.className = "form-status form-status--error";
          statusBox.textContent = msg;
          statusBox.classList.remove("is-hidden");
        },
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. PAGE LOADER
     ------------------------------------------------------------------------ */
  function initPageLoader() {
    const loader = document.getElementById("pageLoader");
    if (!loader) return;

    // Immediately lock scroll so no background content or scrollbar is interactive/visible
    document.documentElement.classList.add("is-loading");
    document.body.classList.add("is-loading");

    function hideLoader() {
      loader.classList.add("is-hidden");
      loader.setAttribute("aria-hidden", "true");
      document.documentElement.classList.remove("is-loading");
      document.body.classList.remove("is-loading");
      if (lenisInstance) lenisInstance.start();
      if (typeof AOS !== "undefined") {
        AOS.refresh();
      }
    }

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      hideLoader();
      return;
    }

    const minDisplayMs = 4500; // 4.5 seconds display time (4-5s)
    const startTime = Date.now();

    function scheduleHide() {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, minDisplayMs - elapsed);
      window.setTimeout(hideLoader, remaining);
    }

    if (document.readyState === "complete") {
      scheduleHide();
    } else {
      window.addEventListener("load", scheduleHide, { once: true });
    }
  }

  /* ------------------------------------------------------------------------
     4. STICKY HEADER SCROLL STATE
     ------------------------------------------------------------------------ */
  function initStickyHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    function updateHeaderState() {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    }

    window.addEventListener("scroll", updateHeaderState, { passive: true });
    updateHeaderState();
  }

  /* ------------------------------------------------------------------------
     5. HERO SLIDER (CAROUSEL WITH VIDEO & IMAGES)
     ------------------------------------------------------------------------ */
  function initHeroSlider() {
    const slider = document.getElementById("heroSlider");
    if (!slider) return;

    const slides = Array.from(slider.querySelectorAll(".hero-slide"));
    const dots = Array.from(slider.querySelectorAll(".hero-slider__dot"));
    const prevBtn = document.getElementById("sliderPrevBtn");
    const nextBtn = document.getElementById("sliderNextBtn");

    if (slides.length <= 1) return;

    let currentIndex = 0;
    const totalSlides = slides.length;
    const AUTOPLAY_INTERVAL = 6500;
    let autoplayTimer = null;
    let touchStartX = 0;
    let touchStartY = 0;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function updateSlide(index) {
      currentIndex = (index + totalSlides) % totalSlides;

      slides.forEach(function (slide, i) {
        const isActive = i === currentIndex;
        slide.classList.toggle("is-active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
      });

      dots.forEach(function (dot, i) {
        const isActive = i === currentIndex;
        dot.classList.toggle("is-active", isActive);
        dot.setAttribute("aria-selected", String(isActive));
      });
    }

    function nextSlide() {
      updateSlide(currentIndex + 1);
    }

    function prevSlide() {
      updateSlide(currentIndex - 1);
    }

    function startAutoplay() {
      if (prefersReducedMotion) return;
      stopAutoplay();
      autoplayTimer = window.setInterval(nextSlide, AUTOPLAY_INTERVAL);
    }

    function stopAutoplay() {
      if (autoplayTimer) {
        window.clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function resetAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    // Button controls
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        prevSlide();
        resetAutoplay();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        nextSlide();
        resetAutoplay();
      });
    }

    // Dot indicators
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        const targetIndex = parseInt(dot.getAttribute("data-index"), 10);
        if (!isNaN(targetIndex)) {
          updateSlide(targetIndex);
          resetAutoplay();
        }
      });
    });

    // Pause on hover or focus
    slider.addEventListener("mouseenter", stopAutoplay);
    slider.addEventListener("mouseleave", startAutoplay);
    slider.addEventListener("focusin", stopAutoplay);
    slider.addEventListener("focusout", startAutoplay);

    // Keyboard navigation
    slider.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        prevSlide();
        resetAutoplay();
      } else if (e.key === "ArrowRight") {
        nextSlide();
        resetAutoplay();
      }
    });

    // Touch swipe gestures
    slider.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length > 0) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true },
    );

    slider.addEventListener(
      "touchend",
      function (e) {
        if (!e.changedTouches || e.changedTouches.length === 0) return;
        const diffX = e.changedTouches[0].clientX - touchStartX;
        const diffY = e.changedTouches[0].clientY - touchStartY;

        // If swipe is primarily horizontal and exceeds threshold
        if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
          if (diffX < 0) {
            nextSlide();
          } else {
            prevSlide();
          }
          resetAutoplay();
        }
      },
      { passive: true },
    );

    // Page visibility change
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopAutoplay();
      } else {
        startAutoplay();
      }
    });

    // Initialize state
    updateSlide(0);
    startAutoplay();
  }

  /* ------------------------------------------------------------------------
     6. SEARCH TRIGGER (HEADER SEARCH BUTTON)
     ------------------------------------------------------------------------ */
  function initHeaderSearch() {
    const searchBtn = document.getElementById("headerSearchBtn");
    if (!searchBtn) return;

    searchBtn.addEventListener("click", function () {
      const getStarted = document.getElementById("getStartedSection");
      if (getStarted) {
        getStarted.scrollIntoView({ behavior: "smooth" });
        const input = document.getElementById("fullName");
        if (input) {
          setTimeout(function () {
            input.focus();
          }, 600);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. FACILITY VIDEO CONTROLLER
     ------------------------------------------------------------------------ */
  function initFacilityVideo() {
    const video = document.getElementById("facilityVideo");
    if (!video) return;

    // Auto-pause video when scrolled off-screen to preserve device performance
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
              if (!video.paused) {
                video.pause();
              }
            } else {
              if (video.paused && video.hasAttribute("autoplay")) {
                video.play().catch(function () {});
              }
            }
          });
        },
        { threshold: 0.2 },
      );
      observer.observe(video);
    }
  }

  /* ------------------------------------------------------------------------
     7b. INNER BANNER VIDEO CONTROLLER
     ------------------------------------------------------------------------ */
  function initPageBannerVideo() {
    const video = document.querySelector(".page-banner__video");
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;

    if (video.hasAttribute("autoplay")) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(function () {});
      }
    }

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
              if (!video.paused) {
                video.pause();
              }
            } else {
              if (video.paused && video.hasAttribute("autoplay")) {
                video.play().catch(function () {});
              }
            }
          });
        },
        { threshold: 0.1 },
      );
      observer.observe(video);
    }
  }

  /* ------------------------------------------------------------------------
     8. AOS (ANIMATE ON SCROLL) INITIALIZATION
     ------------------------------------------------------------------------ */
  function initAOS() {
    if (typeof AOS === "undefined") return;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    AOS.init({
      duration: 750,
      easing: "ease-out-cubic",
      once: true,
      offset: 70,
      disable: prefersReducedMotion,
    });

    // Refresh AOS when all page assets (images, fonts) finish loading
    window.addEventListener("load", function () {
      if (typeof AOS !== "undefined") {
        AOS.refresh();
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. REUSABLE MODAL & POPUP SYSTEM (P1–P9)
     ------------------------------------------------------------------------ */
  let lenisInstance = null;
  let activeModal = null;
  let lastActiveElement = null;

  function openModal(modalId, triggerEl) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    if (activeModal && activeModal !== modal) {
      closeModal(activeModal);
    }

    lastActiveElement = triggerEl || document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    modal.setAttribute("data-lenis-prevent", "");
    document.documentElement.classList.add("modal-open");
    document.documentElement.style.overflow = "hidden";
    document.body.classList.add("modal-open");
    document.body.style.overflow = "hidden";
    if (lenisInstance) lenisInstance.stop();
    const dialog = modal.querySelector(".modal-dialog");
    if (dialog) dialog.scrollTop = 0;
    activeModal = modal;

    // Focus first interactive element or close button
    const focusable = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length > 0) {
      focusable[0].focus();
    }
  }

  function closeModal(modal) {
    if (!modal) modal = activeModal;
    if (!modal) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("modal-open");
    document.documentElement.style.overflow = "";
    document.body.classList.remove("modal-open");
    document.body.style.overflow = "";
    if (lenisInstance) lenisInstance.start();

    // Stop video if video modal
    const videoIframe = modal.querySelector("iframe");
    if (videoIframe && videoIframe.dataset.src) {
      videoIframe.src = "";
    }

    if (lastActiveElement && typeof lastActiveElement.focus === "function") {
      lastActiveElement.focus();
    }
    activeModal = null;
  }

  function initGlobalInquiryModalForm() {
    const form = document.getElementById("globalInquiryForm");
    if (!form) return;

    const sizes = ["00", "0EL", "0", "1", "2", "3", "4", "5"];
    const chips = (name) =>
      sizes
        .map(
          (s) =>
            '<label class="minimal-chip"><input type="checkbox" name="' +
            name +
            '" value="' +
            s +
            '"><span>' +
            s +
            "</span></label>",
        )
        .join("");

    form.innerHTML =
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">' +
      '<div class="field-line"><label class="field-line__label" for="modalInqName">Name<span class="required-star">*</span></label><input class="field-line__input" type="text" id="modalInqName" name="name" placeholder="e.g. Rajesh Sharma" required></div>' +
      '<div class="field-line"><label class="field-line__label" for="modalInqCompany">Company Name<span class="required-star">*</span></label><input class="field-line__input" type="text" id="modalInqCompany" name="company" placeholder="e.g. Medilife Formulations" required></div>' +
      "</div>" +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">' +
      '<div class="field-line"><label class="field-line__label" for="modalInqDesignation">Designation<span class="required-star">*</span></label><input class="field-line__input" type="text" id="modalInqDesignation" name="designation" placeholder="e.g. Production Manager" required></div>' +
      '<div class="field-line"><label class="field-line__label" for="modalInqEmail">Official Email Id<span class="required-star">*</span></label><input class="field-line__input" type="email" id="modalInqEmail" name="email" placeholder="name@company.com" required></div>' +
      "</div>" +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">' +
      '<div class="field-line"><label class="field-line__label" for="modalInqCountry">Country<span class="required-star">*</span></label><input class="field-line__input" type="text" id="modalInqCountry" name="country" placeholder="e.g. India" required></div>' +
      '<div class="field-line"><label class="field-line__label" for="modalInqCity">City<span class="required-star">*</span></label><input class="field-line__input" type="text" id="modalInqCity" name="city" placeholder="e.g. Mumbai" required></div>' +
      "</div>" +
      '<div class="field-line" style="margin-bottom: 0.75rem;">' +
      '<label class="field-line__label" for="modalInqPhone">10 Digit Contact Number<span class="required-star">*</span></label>' +
      '<input class="field-line__input" type="tel" id="modalInqPhone" name="phone" placeholder="e.g. 9876543210" required pattern="[0-9]{10}" minlength="10" maxlength="10" inputmode="numeric" title="Enter a valid 10-digit contact number">' +
      "</div>" +
      '<div class="field-line interest-area-line" style="margin-bottom: 0.75rem;">' +
      '<label class="field-line__label">Interest Area<span class="required-star">*</span></label>' +
      '<div class="interest-minimal" style="margin-top: 0.35rem;">' +
      '<div class="interest-minimal__group"><span class="interest-minimal__title">Gelatin Capsules :</span><div class="interest-minimal__chips">' +
      chips("gelatin_size") +
      "</div></div>" +
      '<div class="interest-minimal__group"><span class="interest-minimal__title">HPMC Capsules :</span><div class="interest-minimal__chips">' +
      chips("hpmc_size") +
      "</div></div>" +
      "</div>" +
      '<span class="field__error" id="modalInterestError" aria-live="polite"></span>' +
      "</div>" +
      '<div class="field-line" style="margin-bottom: 0.85rem;">' +
      '<label class="field-line__label" for="modalInqMessage">How we can help?</label>' +
      '<textarea class="field-line__input field-line__textarea" id="modalInqMessage" name="message" rows="2" placeholder="Specify filling speed, formulations, or trial requirements..."></textarea>' +
      "</div>" +
      '<div class="field-line" style="margin-bottom: 1rem;">' +
      '<div class="recaptcha-card" id="modalRecaptchaWidget">' +
      '<label class="recaptcha-box" for="modalRecaptchaCheck">' +
      '<input type="checkbox" id="modalRecaptchaCheck" class="recaptcha-box__input" required>' +
      '<span class="recaptcha-box__checkbox" aria-hidden="true"><svg class="recaptcha-box__check-icon" viewBox="0 0 16 16" fill="none"><path d="M3 8.5L6.5 12L13 4.5" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" /></svg></span>' +
      '<span class="recaptcha-box__label">I\'m not a robot</span>' +
      "</label>" +
      '<div class="recaptcha-brand"><div class="recaptcha-logo" aria-hidden="true"><svg viewBox="0 0 48 48" width="24" height="24"><path fill="#4285F4" d="M24 4.5c5 0 9.5 1.9 12.9 5l-4.5 4.5C30.2 12.1 27.3 11 24 11c-6.8 0-12.4 4.9-13.8 11.3l-6.3-4.9C7.4 9.6 15 4.5 24 4.5z" /><path fill="#34A853" d="M43.5 24c0 10.8-8.7 19.5-19.5 19.5-5 0-9.5-1.9-12.9-5l4.5-4.5c2.2 1.9 5.1 3 8.4 3 6.8 0 12.4-4.9 13.8-11.3l6.3 4.9c-.4 2.3-1.6 4.4-3.2 6.1z" /><path fill="#4A90E2" d="M24 18c3.3 0 6 2.7 6 6s-2.7 6-6 6-6-2.7-6-6 2.7-6 6-6z" /></svg></div><span class="recaptcha-brand__text">reCAPTCHA</span></div>' +
      "</div>" +
      '<span class="field__error" id="modalRecaptchaCheckError" aria-live="polite"></span>' +
      "</div>" +
      '<button type="submit" class="btn-black-pill" style="width: 100%; justify-content: center;">' +
      '<span class="btn-anim__text"><span class="btn-anim__text-track"><span class="btn-anim__text-item">Send Inquiry</span><span class="btn-anim__text-item btn-anim__text-clone" aria-hidden="true">Send Inquiry</span></span></span>' +
      '<span class="btn-anim__icon"><span class="btn-anim__icon-track"><svg class="btn-anim__icon-item" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2L8 6L4 10" /></svg><svg class="btn-anim__icon-item btn-anim__icon-clone" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2L8 6L4 10" /></svg></span></span>' +
      "</button>";

    const recaptchaWidget = document.getElementById("modalRecaptchaWidget");
    const recaptchaCheck = document.getElementById("modalRecaptchaCheck");
    if (recaptchaWidget && recaptchaCheck) {
      recaptchaWidget.addEventListener("click", function (e) {
        if (e.target !== recaptchaCheck && !e.target.closest("label")) {
          recaptchaCheck.checked = !recaptchaCheck.checked;
        }
        setFieldValidity(
          recaptchaCheck,
          recaptchaCheck.checked,
          "Please confirm you are not a robot.",
        );
      });
    }
  }

  function initModals() {
    initGlobalInquiryModalForm();
    // Open triggers
    document.addEventListener("click", function (e) {
      const trigger = e.target.closest("[data-open-modal]");
      if (trigger) {
        e.preventDefault();
        const modalId = trigger.getAttribute("data-open-modal");

        // Handle pre-fills (e.g. role for job apply, size for sample)
        const modal = document.getElementById(modalId);
        if (!modal) {
          if (modalId === "modalSendInquiry") {
            window.location.href = "contact.html";
          }
          return;
        }
        if (modal) {
          const role = trigger.getAttribute("data-role");
          if (role) {
            const roleEl = modal.querySelector(".modal-role-title");
            if (roleEl) roleEl.textContent = role;
            const roleInput = modal.querySelector("input[name='role']");
            if (roleInput) roleInput.value = role;
          }

          const size = trigger.getAttribute("data-size");
          if (size) {
            const sizeChip = modal.querySelector(".modal-selected-size");
            if (sizeChip) sizeChip.textContent = "Size " + size;
            const sizeInput = modal.querySelector("input[name='size']");
            if (sizeInput) sizeInput.value = size;
          }

          const certTitle = trigger.getAttribute("data-cert-title");
          if (certTitle) {
            const titleEl = modal.querySelector(".modal-cert-title");
            if (titleEl) titleEl.textContent = certTitle;
            const issuerEl = modal.querySelector(".modal-cert-issuer");
            if (issuerEl)
              issuerEl.textContent =
                trigger.getAttribute("data-cert-issuer") || "";
            const certImg = trigger.getAttribute("data-cert-img");
            if (certImg) {
              const imgEl = modal.querySelector(
                ".modal-cert-img, .modal-dialog img",
              );
              if (imgEl) {
                imgEl.src = certImg;
                imgEl.alt = certTitle || "Certificate Preview";
              }
            }
          }

          const videoSrc = trigger.getAttribute("data-video-src");
          if (videoSrc) {
            const iframe = modal.querySelector("iframe");
            if (iframe) {
              iframe.setAttribute(
                "referrerpolicy",
                "strict-origin-when-cross-origin",
              );
              iframe.referrerPolicy = "strict-origin-when-cross-origin";
              iframe.src = videoSrc;
            }
          }

          openModal(modalId, trigger);
        }
        return;
      }

      // Close triggers
      if (
        e.target.closest("[data-close-modal]") ||
        e.target.classList.contains("modal-overlay")
      ) {
        e.preventDefault();
        closeModal();
      }
    });

    // Esc key close
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && activeModal) {
        closeModal();
      }
    });

    // Generic Modal Form Submissions
    const modalForms = document.querySelectorAll(".modal-form");
    modalForms.forEach(function (form) {
      bindBlurValidation(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const statusBox = form.parentElement.querySelector(".modal-success");
        const res = validateFormFields(form);
        let interestOk = true;
        if (form.id === "globalInquiryForm") {
          const interestErr = document.getElementById("modalInterestError");
          interestOk =
            form.querySelectorAll(
              'input[name="gelatin_size"]:checked, input[name="hpmc_size"]:checked',
            ).length > 0;
          if (interestErr)
            interestErr.textContent = interestOk
              ? ""
              : "Please select at least one capsule size.";
        }

        if (!res.allValid || !interestOk) {
          if (res.firstInvalid) res.firstInvalid.focus();
          return;
        }

        const formLabels = {
          globalInquiryForm: "Modal Inquiry",
          quickSampleForm: "Quick Sample Request",
          jobApplyForm: "Job Application",
        };
        submitFormToPhp(form, formLabels[form.id] || "Website Inquiry", {
          onSuccess: function (data) {
            form.style.display = "none";
            if (statusBox) {
              statusBox.classList.remove("is-hidden");
              statusBox.style.display = "block";
            }
            window.setTimeout(function () {
              window.location.href = data.redirect || "thank-you.html";
            }, 900);
          },
          onError: function (msg) {
            alert(msg);
          },
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. INTERACTIVE TABS (GELATIN / HPMC SWITCHER)
     ------------------------------------------------------------------------ */
  function initTabs() {
    const tabContainers = document.querySelectorAll(".type-tabs");
    tabContainers.forEach(function (tabContainer) {
      const buttons = tabContainer.querySelectorAll(".type-tab-btn");
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          buttons.forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          const targetTab = btn.getAttribute("data-tab");
          const tabPanels = document.querySelectorAll(".tab-panel");
          tabPanels.forEach(function (panel) {
            if (panel.getAttribute("data-tab-id") === targetTab) {
              panel.classList.remove("is-hidden");
              panel.style.display = "block";
            } else {
              panel.classList.add("is-hidden");
              panel.style.display = "none";
            }
          });
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     11. COOKIE NOTICE
     ------------------------------------------------------------------------ */
  function initCookieNotice() {
    const notice = document.getElementById("cookieNotice");
    if (!notice) return;
    if (localStorage.getItem("erawat_cookie_accepted") === "true") {
      notice.classList.add("is-hidden");
      return;
    }
    notice.classList.remove("is-hidden");
    const acceptBtn = notice.querySelector("#acceptCookiesBtn");
    if (acceptBtn) {
      acceptBtn.addEventListener("click", function () {
        localStorage.setItem("erawat_cookie_accepted", "true");
        notice.classList.add("is-hidden");
      });
    }
  }

  /* ------------------------------------------------------------------------
     12. SIZE SELECTOR ON PRODUCT DETAIL
     ------------------------------------------------------------------------ */
  function initProductDetailSize() {
    const switcher = document.getElementById("productSizeSwitcher");
    if (!switcher) return;

    // Check URL param ?size=
    const params = new URLSearchParams(window.location.search);
    const sizeParam = params.get("size");

    const specsBySize = {
      "00": {
        volume: "0.91 ml",
        capLen: "11.8 mm",
        bodyLen: "20.2 mm",
        lockedLen: "23.3 mm",
        capDia: "8.53 mm",
        bodyDia: "8.18 mm",
        weight: "122 mg",
      },
      "0EL": {
        volume: "0.78 ml",
        capLen: "12.0 mm",
        bodyLen: "21.5 mm",
        lockedLen: "24.2 mm",
        capDia: "7.65 mm",
        bodyDia: "7.34 mm",
        weight: "108 mg",
      },
      0: {
        volume: "0.68 ml",
        capLen: "10.9 mm",
        bodyLen: "18.5 mm",
        lockedLen: "21.6 mm",
        capDia: "7.64 mm",
        bodyDia: "7.33 mm",
        weight: "96 mg",
      },
      1: {
        volume: "0.50 ml",
        capLen: "9.8 mm",
        bodyLen: "16.5 mm",
        lockedLen: "19.4 mm",
        capDia: "6.91 mm",
        bodyDia: "6.63 mm",
        weight: "76 mg",
      },
      2: {
        volume: "0.37 ml",
        capLen: "8.9 mm",
        bodyLen: "15.2 mm",
        lockedLen: "17.6 mm",
        capDia: "6.35 mm",
        bodyDia: "6.07 mm",
        weight: "61 mg",
      },
      3: {
        volume: "0.30 ml",
        capLen: "8.0 mm",
        bodyLen: "13.3 mm",
        lockedLen: "15.7 mm",
        capDia: "5.82 mm",
        bodyDia: "5.57 mm",
        weight: "48 mg",
      },
      4: {
        volume: "0.21 ml",
        capLen: "7.2 mm",
        bodyLen: "12.1 mm",
        lockedLen: "14.3 mm",
        capDia: "5.31 mm",
        bodyDia: "5.05 mm",
        weight: "38 mg",
      },
      5: {
        volume: "0.13 ml",
        capLen: "6.2 mm",
        bodyLen: "9.4 mm",
        lockedLen: "11.1 mm",
        capDia: "4.91 mm",
        bodyDia: "4.68 mm",
        weight: "28 mg",
      },
    };

    function updateSizeDisplay(sizeKey) {
      const data = specsBySize[sizeKey];
      if (!data) return;

      const titleEl = document.getElementById("productDetailTitle");
      if (titleEl)
        titleEl.textContent = "Size " + sizeKey + " Empty Hard Capsule";

      const breadcrumbEl = document.getElementById("productBreadcrumbSize");
      if (breadcrumbEl) breadcrumbEl.textContent = "Size " + sizeKey;

      const volEl = document.getElementById("specVolume");
      if (volEl) volEl.textContent = data.volume;
      const capLenEl = document.getElementById("specCapLen");
      if (capLenEl) capLenEl.textContent = data.capLen;
      const bodyLenEl = document.getElementById("specBodyLen");
      if (bodyLenEl) bodyLenEl.textContent = data.bodyLen;
      const lockedLenEl = document.getElementById("specLockedLen");
      if (lockedLenEl) lockedLenEl.textContent = data.lockedLen;
      const capDiaEl = document.getElementById("specCapDia");
      if (capDiaEl) capDiaEl.textContent = data.capDia;
      const bodyDiaEl = document.getElementById("specBodyDia");
      if (bodyDiaEl) bodyDiaEl.textContent = data.bodyDia;
      const weightEl = document.getElementById("specWeight");
      if (weightEl) weightEl.textContent = data.weight;

      // Update active chip state
      const chips = switcher.querySelectorAll(".size-chip");
      chips.forEach((c) => {
        const isActive = c.getAttribute("data-size") === sizeKey;
        c.classList.toggle("is-active", isActive);
      });

      // Update sample button data-size
      const sampleBtn = document.getElementById("productRequestSampleBtn");
      if (sampleBtn) sampleBtn.setAttribute("data-size", sizeKey);
    }

    switcher.addEventListener("click", function (e) {
      const chip = e.target.closest(".size-chip");
      if (chip) {
        e.preventDefault();
        const selectedSize = chip.getAttribute("data-size");
        updateSizeDisplay(selectedSize);
        if (window.history.pushState) {
          const newUrl = window.location.pathname + "?size=" + selectedSize;
          window.history.pushState({ size: selectedSize }, "", newUrl);
        }
      }
    });

    if (sizeParam && specsBySize[sizeParam]) {
      updateSizeDisplay(sizeParam);
    } else {
      updateSizeDisplay("0");
    }
  }

  /* ------------------------------------------------------------------------
     12b. CAREERS ACCORDION & JOIN US APPLICATION FORM
     ------------------------------------------------------------------------ */
  function initCareersAccordionAndForm() {
    const accordionWrap = document.getElementById("careersAccordion");
    if (accordionWrap) {
      const headers = accordionWrap.querySelectorAll(
        ".career-accordion-header",
      );
      headers.forEach(function (header) {
        header.addEventListener("click", function () {
          const isExpanded = header.getAttribute("aria-expanded") === "true";
          const targetId = header.getAttribute("aria-controls");
          const body = document.getElementById(targetId);
          const icon = header.querySelector(".career-accordion-icon");

          // Close other items for clean accordion UX
          headers.forEach(function (otherHeader) {
            if (otherHeader !== header) {
              otherHeader.setAttribute("aria-expanded", "false");
              const otherBody = document.getElementById(
                otherHeader.getAttribute("aria-controls"),
              );
              if (otherBody) otherBody.hidden = true;
              const otherIcon = otherHeader.querySelector(
                ".career-accordion-icon",
              );
              if (otherIcon) otherIcon.textContent = "+";
            }
          });

          if (isExpanded) {
            header.setAttribute("aria-expanded", "false");
            if (body) body.hidden = true;
            if (icon) icon.textContent = "+";
          } else {
            header.setAttribute("aria-expanded", "true");
            if (body) body.hidden = false;
            if (icon) icon.textContent = "×";
          }
        });
      });
    }

    // Apply Now button click handler
    document.addEventListener("click", function (e) {
      const applyBtn = e.target.closest(".career-apply-btn");
      if (applyBtn) {
        e.preventDefault();
        const role = applyBtn.getAttribute("data-role");
        const functional = applyBtn.getAttribute("data-functional");

        const targetSection = document.getElementById("joinUsSection");
        const funcSelect = document.getElementById("joinFunctionalArea");
        const levelSelect = document.getElementById("joinLevelApplied");
        const firstNameInput = document.getElementById("joinFirstName");
        const joinCard = document.getElementById("joinUsCard");

        if (funcSelect && functional) {
          for (let i = 0; i < funcSelect.options.length; i++) {
            if (funcSelect.options[i].value === functional) {
              funcSelect.selectedIndex = i;
              break;
            }
          }
        }

        if (levelSelect && role) {
          for (let i = 0; i < levelSelect.options.length; i++) {
            if (levelSelect.options[i].value === role) {
              levelSelect.selectedIndex = i;
              break;
            }
          }
        }

        if (targetSection) {
          targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        if (joinCard) {
          joinCard.classList.add("is-highlighted");
          setTimeout(function () {
            joinCard.classList.remove("is-highlighted");
          }, 2000);
        }

        if (firstNameInput) {
          setTimeout(function () {
            firstNameInput.focus();
          }, 600);
        }
      }
    });

    // File name display
    const resumeInput = document.getElementById("joinResumeFile");
    const fileNameDisplay = document.getElementById("selectedFileName");
    if (resumeInput && fileNameDisplay) {
      resumeInput.addEventListener("change", function () {
        if (this.files && this.files.length > 0) {
          const file = this.files[0];
          const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
          fileNameDisplay.innerHTML =
            "<strong>Selected:</strong> " + file.name + " (" + sizeMb + " MB)";
        } else {
          fileNameDisplay.textContent = "";
        }
      });
    }

    // Join Us Form submission
    const joinForm = document.getElementById("joinUsForm");
    const joinStatus = document.getElementById("joinUsFormStatus");
    if (joinForm) {
      bindBlurValidation(joinForm);
      joinForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const res = validateFormFields(joinForm);
        let isValid = res.allValid;

        // Check resume file
        if (
          resumeInput &&
          (!resumeInput.files || resumeInput.files.length === 0)
        ) {
          isValid = false;
          if (fileNameDisplay) {
            fileNameDisplay.innerHTML =
              "<span style='color: #dc2626;'>Please select a resume file (PDF, DOC, DOCX).</span>";
          }
        }

        if (!isValid) {
          if (joinStatus) {
            joinStatus.className = "form-status form-status--error";
            joinStatus.textContent =
              "Please fill in all required fields and upload your resume.";
            joinStatus.classList.remove("is-hidden");
          }
          if (res.firstInvalid) res.firstInvalid.focus();
          return;
        }

        const submitBtn = joinForm.querySelector("button[type='submit']");
        if (submitBtn) {
          submitBtn.textContent = "Submitting Application...";
        }

        submitFormToPhp(joinForm, "Career Application", {
          onSuccess: function (data) {
            if (submitBtn) {
              submitBtn.innerHTML = "Submit Application &rarr;";
            }
            if (joinStatus) {
              joinStatus.className = "form-status form-status--success";
              joinStatus.innerHTML =
                "<strong>Thank you for applying!</strong> Your application has been received by the Erawat HR & Technical Recruitment panel. Redirecting...";
              joinStatus.classList.remove("is-hidden");
            }
            joinForm.reset();
            if (fileNameDisplay) fileNameDisplay.textContent = "";
            window.location.href = data.redirect || "thank-you.html";
          },
          onError: function (msg) {
            if (submitBtn) {
              submitBtn.innerHTML = "Submit Application &rarr;";
            }
            if (joinStatus) {
              joinStatus.className = "form-status form-status--error";
              joinStatus.textContent = msg;
              joinStatus.classList.remove("is-hidden");
            }
          },
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     12c. PRODUCT RANGE SPECS EXPLORER TABS
     ------------------------------------------------------------------------ */
  function initSpecsTabs() {
    const tabBtns = document.querySelectorAll(".specs-tab-btn");
    if (tabBtns.length) {
      tabBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          const targetTab = btn.getAttribute("data-spec-tab");
          tabBtns.forEach(function (b) {
            b.classList.remove("is-active");
            b.setAttribute("aria-selected", "false");
          });
          btn.classList.add("is-active");
          btn.setAttribute("aria-selected", "true");

          const panels = document.querySelectorAll(".specs-tab-panel");
          panels.forEach(function (p) {
            if (p.getAttribute("data-panel-id") === targetTab) {
              p.classList.add("is-active");
              p.style.display = "block";
            } else {
              p.classList.remove("is-active");
              p.style.display = "none";
            }
          });
        });
      });
    }

    // Diagram links jumping directly to matching tab
    document.addEventListener("click", function (e) {
      const jumpTrigger = e.target.closest("[data-jump-spec-tab]");
      if (jumpTrigger) {
        const tabKey = jumpTrigger.getAttribute("data-jump-spec-tab");
        const matchingBtn = document.querySelector(
          '.specs-tab-btn[data-spec-tab="' + tabKey + '"]',
        );
        if (matchingBtn) {
          matchingBtn.click();
          const targetSection = document.getElementById("specsExplorer");
          if (targetSection) {
            targetSection.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        }
      }
    });

    // Mobile tap support for flowchart tooltips
    document.addEventListener("click", function (e) {
      const specItem = e.target.closest(".tree-spec-item");
      const tooltipBox = e.target.closest(
        ".tree-box-card-red, .tree-box-card-green-sizes, .tree-box-item--has-tooltip",
      );

      if (!specItem && !tooltipBox) {
        document
          .querySelectorAll(
            ".tree-spec-item.is-active, .tree-box-card-red.is-tooltip-open, .tree-box-card-green-sizes.is-tooltip-open",
          )
          .forEach(function (el) {
            el.classList.remove("is-active", "is-tooltip-open");
          });
        return;
      }

      if (specItem) {
        const wasActive = specItem.classList.contains("is-active");
        document
          .querySelectorAll(".tree-spec-item.is-active")
          .forEach(function (el) {
            el.classList.remove("is-active");
          });
        if (!wasActive) specItem.classList.add("is-active");
      }

      if (tooltipBox && !e.target.closest(".tree-link-size")) {
        const wasActive = tooltipBox.classList.contains("is-tooltip-open");
        document
          .querySelectorAll(
            ".tree-box-card-red.is-tooltip-open, .tree-box-card-green-sizes.is-tooltip-open",
          )
          .forEach(function (el) {
            el.classList.remove("is-tooltip-open");
          });
        if (!wasActive) tooltipBox.classList.add("is-tooltip-open");
      }
    });
  }

  /* ------------------------------------------------------------------------
     12b. LENIS SMOOTH SCROLL
     ------------------------------------------------------------------------ */
  function initLenis() {
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    function startLenis() {
      if (typeof Lenis === "undefined" || lenisInstance) return;
      if (window.innerWidth < 768) return;

      var hasGsapTicker = !!(window.gsap && window.ScrollTrigger);
      lenisInstance = new Lenis({
        duration: 0.95,
        easing: function (t) {
          return 1 - Math.pow(1 - t, 3);
        },
        smoothWheel: true,
        smoothTouch: false,
        autoRaf: !hasGsapTicker,
        anchors: true,
      });

      if (hasGsapTicker) {
        lenisInstance.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add(function (time) {
          if (lenisInstance) lenisInstance.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      }

      if (
        document.documentElement.classList.contains("is-loading") ||
        activeModal
      ) {
        lenisInstance.stop();
      }
    }

    if (typeof Lenis !== "undefined") {
      startLenis();
      return;
    }

    const script = document.createElement("script");
    script.src = "js/lenis.min.js";
    script.defer = true;
    script.onload = startLenis;
    document.head.appendChild(script);
  }

  /* ------------------------------------------------------------------------
     12c. PAGE FORMS (CONTACT & REQUEST SAMPLE)
     ------------------------------------------------------------------------ */
  function initPageForms() {
    [
      {
        formId: "contactPageForm",
        formType: "Contact Form",
        statusId: "contactFormStatus",
        successMsg: "Thank you! Your message has been received. Redirecting...",
      },
      {
        formId: "sampleDispatchForm",
        formType: "Sample Dispatch Request",
        statusId: "sampleFormStatus",
        successMsg:
          "Thank you! Your sample dispatch request has been received. Redirecting...",
      },
    ].forEach(function (cfg) {
      const form = document.getElementById(cfg.formId);
      const statusBox = document.getElementById(cfg.statusId);
      if (!form) return;

      bindBlurValidation(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const res = validateFormFields(form);
        if (!res.allValid) {
          if (statusBox) {
            statusBox.className = "form-status form-status--error";
            statusBox.textContent =
              "Please correct the highlighted fields before submitting.";
            statusBox.classList.remove("is-hidden");
          }
          if (res.firstInvalid) res.firstInvalid.focus();
          return;
        }
        submitFormToPhp(form, cfg.formType, {
          onSuccess: function (data) {
            if (statusBox) {
              statusBox.className = "form-status form-status--success";
              statusBox.textContent = cfg.successMsg;
              statusBox.classList.remove("is-hidden");
            }
            form.reset();
            window.location.href = data.redirect || "thank-you.html";
          },
          onError: function (msg) {
            if (statusBox) {
              statusBox.className = "form-status form-status--error";
              statusBox.textContent = msg;
              statusBox.classList.remove("is-hidden");
            }
          },
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     12d. CTA OUTLINE BUTTON TEXT ROLL ANIMATION
     ------------------------------------------------------------------------ */
  function initCtaOutlineButtonAnim() {
    document
      .querySelectorAll(".cta-band .btn-outline-white")
      .forEach(function (btn) {
        if (btn.querySelector(".btn-anim__text")) return;
        const label = btn.textContent.trim();
        if (!label) return;
        const wrap = document.createElement("span");
        wrap.className = "btn-anim__text";
        const track = document.createElement("span");
        track.className = "btn-anim__text-track";
        const item = document.createElement("span");
        item.className = "btn-anim__text-item";
        item.textContent = label;
        const clone = document.createElement("span");
        clone.className = "btn-anim__text-item btn-anim__text-clone";
        clone.setAttribute("aria-hidden", "true");
        clone.textContent = label;
        track.appendChild(item);
        track.appendChild(clone);
        wrap.appendChild(track);
        btn.textContent = "";
        btn.appendChild(wrap);
      });
  }

  /* ------------------------------------------------------------------------
     12e. HOME FAQ ACCORDION & READ MORE TOGGLE
     ------------------------------------------------------------------------ */
  function initHomeFaq() {
    const list = document.getElementById("homeFaqList");
    const btn = document.getElementById("faqReadMoreBtn");
    if (!list) return;

    list.addEventListener("click", function (e) {
      const trigger = e.target.closest(".faq-trigger");
      if (!trigger) return;
      const item = trigger.closest(".faq-item");
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      const isOpen = trigger.getAttribute("aria-expanded") === "true";

      if (!isOpen) {
        list.querySelectorAll('.faq-trigger[aria-expanded="true"]').forEach(function (otherTrigger) {
          if (otherTrigger === trigger) return;
          const otherItem = otherTrigger.closest(".faq-item");
          const otherPanelId = otherTrigger.getAttribute("aria-controls");
          const otherPanel = otherPanelId ? document.getElementById(otherPanelId) : null;
          otherTrigger.setAttribute("aria-expanded", "false");
          if (otherItem) otherItem.classList.remove("is-open");
          if (otherPanel) otherPanel.hidden = true;
        });
      }

      trigger.setAttribute("aria-expanded", String(!isOpen));
      if (item) item.classList.toggle("is-open", !isOpen);
      if (panel) panel.hidden = isOpen;
    });

    if (btn) {
      btn.addEventListener("click", function () {
        const expanded = list.classList.toggle("is-expanded");
        btn.setAttribute("aria-expanded", String(expanded));
        btn.querySelectorAll(".btn-anim__text-item").forEach(function (el) {
          el.textContent = expanded ? "Show Less" : "Read More";
        });

        const reduce =
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (expanded && !reduce && window.gsap) {
          const extras = list.querySelectorAll(".faq-item--extra");
          window.gsap.fromTo(
            extras,
            { y: 40, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              stagger: 0.04,
              ease: "power3.out",
              force3D: true,
              clearProps: "transform",
            },
          );
        }
        if (window.ScrollTrigger) {
          window.ScrollTrigger.refresh();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     13. INITIALIZATION
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initPageLoader();
    initLenis();
    initStickyHeader();
    initHeroSlider();
    initFacilityVideo();
    initPageBannerVideo();
    initHeaderSearch();
    initMobileNav();
    initInquiryForm();
    initPageForms();
    initModals();
    initTabs();
    initCookieNotice();
    initProductDetailSize();
    initCareersAccordionAndForm();
    initSpecsTabs();
    initCtaOutlineButtonAnim();
    initHomeFaq();
    initAOS();
  });
})();
