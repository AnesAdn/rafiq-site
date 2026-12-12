(() => {
  "use strict";

  const root = document.documentElement;
  const safeGet = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) {
      return fallback;
    }
  };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, value); } catch (_) {}
  };

  // Respect the visitor's saved choice, or the device preference on first visit.
  const savedTheme = safeGet("rafiq-site-theme", "");
  const prefersLight = window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: light)").matches;
  root.dataset.theme = savedTheme === "light" || (!savedTheme && prefersLight) ? "light" : "dark";

  const themeButton = document.querySelector("[data-theme-toggle]");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const renderTheme = () => {
    const light = root.dataset.theme === "light";
    if (themeButton) {
      themeButton.textContent = light ? "☾" : "☼";
      themeButton.setAttribute("aria-label", light ? "تفعيل المظهر الداكن" : "تفعيل المظهر الفاتح");
      themeButton.setAttribute("aria-pressed", String(light));
      themeButton.title = light ? "المظهر الداكن" : "المظهر الفاتح";
    }
    if (themeMeta) themeMeta.setAttribute("content", light ? "#f4f7f3" : "#071b18");
  };
  if (themeButton) {
    renderTheme();
    themeButton.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      safeSet("rafiq-site-theme", root.dataset.theme);
      renderTheme();
    });
    window.addEventListener("storage", event => {
      if (event.key !== "rafiq-site-theme" || !event.newValue) return;
      root.dataset.theme = event.newValue === "light" ? "light" : "dark";
      renderTheme();
    });
  }

  // Mobile navigation: close on selection, outside tap, or Escape.
  const menuButton = document.querySelector("[data-menu-toggle]");
  const nav = document.getElementById("main-nav");
  if (menuButton && nav) {
    const closeMenu = (restoreFocus = false) => {
      nav.classList.remove("is-open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "فتح القائمة");
      if (restoreFocus) menuButton.focus();
    };
    menuButton.addEventListener("click", () => {
      const open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
      if (open) {
        const firstLink = nav.querySelector("a");
        if (firstLink && window.innerWidth <= 800) firstLink.focus();
      }
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => closeMenu()));
    document.addEventListener("click", event => {
      if (nav.classList.contains("is-open") &&
          !nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) closeMenu(true);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 800) closeMenu();
    });
  }

  document.querySelectorAll(".current-year").forEach(node => {
    node.textContent = String(new Date().getFullYear());
  });

  // Native share when available, with a copy fallback on other browsers.
  document.querySelectorAll("[data-share]").forEach(button => {
    button.addEventListener("click", async () => {
      const shareData = {
        title: document.title,
        text: "تعرّف على تطبيق رفيق المسلم",
        url: window.location.href.split("#")[0]
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
        } else if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(shareData.url);
          button.textContent = "تم نسخ الرابط";
        } else {
          window.prompt("انسخ رابط الموقع:", shareData.url);
        }
      } catch (_) {}
    });
  });

  document.querySelectorAll("[data-copy]").forEach(button => {
    button.addEventListener("click", async () => {
      const value = button.getAttribute("data-copy") || "";
      try {
        if (!navigator.clipboard) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(value);
        const old = button.textContent;
        button.textContent = "تم النسخ";
        window.setTimeout(() => { button.textContent = old; }, 1800);
      } catch (_) {
        window.prompt("انسخ النص:", value);
      }
    });
  });

  // Keep a separate local tasbih count for each selected dhikr.
  document.querySelectorAll("[data-tasbih]").forEach(widget => {
    const countNode = widget.querySelector("[data-count]");
    const targetNode = widget.querySelector("[data-target]");
    const dhikrSelect = widget.querySelector("[data-dhikr]");
    const targetSelect = widget.querySelector("[data-target-select]");
    const tap = widget.querySelector("[data-tap]");
    const reset = widget.querySelector("[data-reset]");
    if (!countNode || !targetNode || !tap || !reset) return;

    const storageKey = () => "rafiq-site-tasbih:" +
      encodeURIComponent(dhikrSelect ? dhikrSelect.value : "default");
    const readCount = () => {
      const value = Number.parseInt(safeGet(storageKey(), "0"), 10);
      return Number.isFinite(value) && value > 0 ? value : 0;
    };
    let count = readCount();

    const render = () => {
      const target = targetSelect ? Number(targetSelect.value) : 33;
      countNode.textContent = String(count);
      targetNode.textContent = String(target);
      const dhikr = dhikrSelect ? dhikrSelect.value : "الذكر";
      tap.setAttribute("aria-label", "زيادة عداد " + dhikr + "؛ العدد " + count);
      tap.setAttribute("aria-pressed", "false");
      if (count >= target && target > 0) {
        tap.setAttribute("title", "أحسنت، وصلت إلى الهدف");
      } else {
        tap.removeAttribute("title");
      }
    };

    tap.addEventListener("click", () => {
      count += 1;
      safeSet(storageKey(), String(count));
      render();
    });
    reset.addEventListener("click", () => {
      count = 0;
      safeSet(storageKey(), "0");
      render();
    });
    if (dhikrSelect) dhikrSelect.addEventListener("change", () => {
      count = readCount();
      render();
    });
    if (targetSelect) targetSelect.addEventListener("change", render);
    render();
  });

  // Instant, Arabic-aware filtering for the help centre.
  const faqSearch = document.querySelector("[data-faq-search]");
  if (faqSearch) {
    const faqItems = Array.from(document.querySelectorAll(".faq-item"));
    const countNode = document.querySelector("[data-faq-count]");
    const emptyNode = document.querySelector("[data-faq-empty]");
    const clearButton = document.querySelector("[data-faq-clear]");
    const normalize = value => value
      .toLocaleLowerCase("ar")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ـ/g, "")
      .trim();

    const filterFaqs = () => {
      const query = normalize(faqSearch.value);
      let visible = 0;
      faqItems.forEach(item => {
        const matches = !query || normalize(item.textContent).includes(query);
        item.hidden = !matches;
        if (matches) visible += 1;
      });
      if (countNode) countNode.textContent = query
        ? "عدد النتائج: " + visible
        : "جميع الأسئلة (" + visible + ")";
      if (emptyNode) emptyNode.hidden = visible !== 0;
      if (clearButton) clearButton.hidden = !faqSearch.value;
    };
    faqSearch.addEventListener("input", filterFaqs);
    if (clearButton) clearButton.addEventListener("click", () => {
      faqSearch.value = "";
      filterFaqs();
      faqSearch.focus();
    });
    filterFaqs();
  }

  // Accessible image viewer with previous/next navigation.
  const dialog = document.getElementById("image-dialog");
  if (dialog) {
    const dialogImage = dialog.querySelector("img");
    const closeButton = dialog.querySelector("[data-lightbox-close]");
    const previousButton = dialog.querySelector("[data-lightbox-prev]");
    const nextButton = dialog.querySelector("[data-lightbox-next]");
    const caption = dialog.querySelector("[data-lightbox-caption]");
    let activeGallery = [];
    let activeIndex = 0;
    let lastOpener = null;

    const visibleGallery = () => Array.from(document.querySelectorAll("[data-lightbox]"))
      .filter(button => !button.hidden && button.querySelector("img"));

    const renderLightbox = () => {
      const button = activeGallery[activeIndex];
      const image = button && button.querySelector("img");
      if (!image || !dialogImage) return;
      dialogImage.src = image.currentSrc || image.src;
      dialogImage.alt = image.alt || "صورة من تطبيق رفيق المسلم";
      if (caption) {
        const title = button.querySelector(".screen-meta strong, span");
        caption.textContent = title ? title.textContent.trim() : image.alt;
      }
      if (previousButton) previousButton.disabled = activeGallery.length < 2;
      if (nextButton) nextButton.disabled = activeGallery.length < 2;
    };

    const moveLightbox = direction => {
      if (!activeGallery.length) return;
      activeIndex = (activeIndex + direction + activeGallery.length) % activeGallery.length;
      renderLightbox();
    };

    document.querySelectorAll("[data-lightbox]").forEach(button => {
      button.addEventListener("click", () => {
        activeGallery = visibleGallery();
        activeIndex = activeGallery.indexOf(button);
        if (activeIndex < 0) return;
        lastOpener = button;
        renderLightbox();
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
        if (closeButton) closeButton.focus();
      });
    });

    if (closeButton) closeButton.addEventListener("click", () => dialog.close());
    if (previousButton) previousButton.addEventListener("click", () => moveLightbox(-1));
    if (nextButton) nextButton.addEventListener("click", () => moveLightbox(1));
    dialog.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") { event.preventDefault(); moveLightbox(1); }
      if (event.key === "ArrowRight") { event.preventDefault(); moveLightbox(-1); }
    });
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (dialogImage) dialogImage.removeAttribute("src");
      if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
    });
  }

  // Reading progress and a discreet return-to-top control on long pages.
  const progress = document.createElement("div");
  progress.className = "reading-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  const topButton = document.createElement("button");
  topButton.className = "back-to-top";
  topButton.type = "button";
  topButton.setAttribute("aria-label", "العودة إلى أعلى الصفحة");
  topButton.title = "العودة إلى أعلى الصفحة";
  topButton.textContent = "↑";
  document.body.appendChild(topButton);

  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  topButton.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });

  let scrollQueued = false;
  const updateScrollUI = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progress.style.transform = "scaleX(" + percent + ")";
    topButton.classList.toggle("is-visible", window.scrollY > 420);
    scrollQueued = false;
  };
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateScrollUI);
  }, { passive: true });
  updateScrollUI();

  // Filter the screenshot gallery without reloading the page.
  const screenFilters = Array.from(document.querySelectorAll("[data-screen-filter]"));
  const screenCards = Array.from(document.querySelectorAll("[data-screen-card]"));
  const screenCount = document.querySelector("[data-screen-count]");
  if (screenFilters.length && screenCards.length) {
    const applyScreenFilter = filter => {
      let visible = 0;
      screenCards.forEach(card => {
        const show = filter === "all" || card.dataset.category === filter;
        card.hidden = !show;
        if (show) visible += 1;
      });
      screenFilters.forEach(button => {
        const active = button.dataset.screenFilter === filter;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      if (screenCount) screenCount.textContent = visible + " واجهات معروضة";
    };
    screenFilters.forEach(button => button.addEventListener("click", () => {
      applyScreenFilter(button.dataset.screenFilter || "all");
    }));
    applyScreenFilter("all");
  }

  // Add subtle reveal effects only when motion is allowed.
  const motionAllowed = !reducedMotion && "IntersectionObserver" in window;
  if (motionAllowed) {
    const revealItems = document.querySelectorAll(
      ".feature-card, .feature-detail, .showcase-tile, .step-card, .contact-card, .cta-band"
    );
    revealItems.forEach(item => item.classList.add("reveal-pending"));
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("reveal-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealItems.forEach(item => revealObserver.observe(item));
  }

  // Offer native installation when the browser supports the install prompt.
  const installButtons = Array.from(document.querySelectorAll("[data-install-app]"));
  let deferredInstallPrompt = null;
  const runningStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true;

  if (installButtons.length && !runningStandalone) {
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButtons.forEach(button => { button.hidden = false; });
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installButtons.forEach(button => { button.hidden = true; });
    });

    installButtons.forEach(button => {
      button.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        const promptEvent = deferredInstallPrompt;
        deferredInstallPrompt = null;
        button.disabled = true;
        try {
          await promptEvent.prompt();
          await promptEvent.userChoice;
        } catch (_) {
          // The browser owns the installation UI and may dismiss it.
        } finally {
          button.disabled = false;
          installButtons.forEach(item => { item.hidden = true; });
        }
      });
    });
  }

  // Register a lightweight offline cache for the static site.
  if ("serviceWorker" in navigator && window.location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => {});
    }, { once: true });
  }


  // Interactive product preview: switch between real app screenshots.
  const experienceTabs = Array.from(document.querySelectorAll("[data-experience-tab]"));
  if (experienceTabs.length) {
    const previewImage = document.querySelector("[data-experience-image]");
    const eyebrow = document.querySelector("[data-experience-eyebrow]");
    const title = document.querySelector("[data-experience-title]");
    const description = document.querySelector("[data-experience-description]");
    const index = document.querySelector("[data-experience-index]");
    const moreLink = document.querySelector("[data-experience-link]");

    const activateExperience = button => {
      experienceTabs.forEach(tab => {
        const active = tab === button;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-pressed", String(active));
      });
      if (eyebrow) eyebrow.textContent = button.dataset.eyebrow || "";
      if (title) title.textContent = button.dataset.title || "";
      if (description) description.textContent = button.dataset.description || "";
      if (index) index.textContent = button.textContent.match(/\b0[1-3]\b/)?.[0] || "01";
      if (moreLink && button.dataset.link) moreLink.href = button.dataset.link;

      if (previewImage && button.dataset.image) {
        previewImage.classList.add("is-changing");
        const nextImage = new Image();
        nextImage.onload = () => {
          previewImage.src = button.dataset.image;
          previewImage.alt = button.dataset.alt || "واجهة من تطبيق رفيق المسلم";
          requestAnimationFrame(() => previewImage.classList.remove("is-changing"));
        };
        nextImage.onerror = () => previewImage.classList.remove("is-changing");
        nextImage.src = button.dataset.image;
      }
    };
    experienceTabs.forEach((button, position) => {
      button.addEventListener("click", () => activateExperience(button));
      button.addEventListener("keydown", event => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp" &&
            event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const step = (event.key === "ArrowDown" || event.key === "ArrowRight") ? 1 : -1;
        const next = experienceTabs[(position + step + experienceTabs.length) % experienceTabs.length];
        next.focus();
        activateExperience(next);
      });
    });
  }

  // Restrained 3D pointer lighting for large cards on precise-pointer devices.
  const finePointer = window.matchMedia &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && !reducedMotion) {
    document.querySelectorAll(".bento-card, .showcase-tile").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--spot-x", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--spot-y", (y * 100).toFixed(1) + "%");
        card.style.setProperty("--tilt-x", ((.5 - y) * 2.2).toFixed(2) + "deg");
        card.style.setProperty("--tilt-y", ((x - .5) * 2.2).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        card.style.removeProperty("--spot-x");
        card.style.removeProperty("--spot-y");
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      });
    });
  }

})();