(() => {
  "use strict";
  const root = document.documentElement;
  const safeGet = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch (_) { return fallback; }
  };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, value); } catch (_) {}
  };

  const savedTheme = safeGet("rafiq-site-theme", "dark");
  root.dataset.theme = savedTheme === "light" ? "light" : "dark";
  const themeButton = document.querySelector("[data-theme-toggle]");
  const renderTheme = () => {
    if (!themeButton) return;
    const light = root.dataset.theme === "light";
    themeButton.textContent = light ? "☾" : "☼";
    themeButton.setAttribute("aria-label", light ? "تفعيل المظهر الداكن" : "تفعيل المظهر الفاتح");
    themeButton.setAttribute("aria-pressed", String(light));
    themeButton.title = light ? "المظهر الداكن" : "المظهر الفاتح";
  };
  if (themeButton) {
    renderTheme();
    themeButton.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      safeSet("rafiq-site-theme", root.dataset.theme);
      renderTheme();
    });
  }

  const menuButton = document.querySelector("[data-menu-toggle]");
  const nav = document.getElementById("main-nav");
  if (menuButton && nav) {
    const closeMenu = () => {
      nav.classList.remove("is-open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "فتح القائمة");
    };
    menuButton.addEventListener("click", () => {
      const open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
    window.addEventListener("resize", () => { if (window.innerWidth > 800) closeMenu(); });
  }

  document.querySelectorAll(".current-year").forEach(node => {
    node.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll("[data-share]").forEach(button => {
    button.addEventListener("click", async () => {
      const shareData = { title: document.title, text: "تعرّف على تطبيق رفيق المسلم", url: window.location.href.split("#")[0] };
      try {
        if (navigator.share) await navigator.share(shareData);
        else if (navigator.clipboard && window.isSecureContext) {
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
        await navigator.clipboard.writeText(value);
        const old = button.textContent;
        button.textContent = "تم النسخ";
        window.setTimeout(() => { button.textContent = old; }, 1800);
      } catch (_) {
        window.prompt("انسخ النص:", value);
      }
    });
  });

  document.querySelectorAll("[data-tasbih]").forEach(widget => {
    const countNode = widget.querySelector("[data-count]");
    const targetNode = widget.querySelector("[data-target]");
    const dhikrSelect = widget.querySelector("[data-dhikr]");
    const targetSelect = widget.querySelector("[data-target-select]");
    const tap = widget.querySelector("[data-tap]");
    const reset = widget.querySelector("[data-reset]");
    if (!countNode || !targetNode || !tap || !reset) return;
    let count = Math.max(0, Number.parseInt(safeGet("rafiq-site-tasbih-count", "0"), 10) || 0);
    const render = () => {
      const target = targetSelect ? Number(targetSelect.value) : 33;
      countNode.textContent = String(count);
      targetNode.textContent = String(target);
      if (dhikrSelect) tap.setAttribute("aria-label", "زيادة عداد " + dhikrSelect.value + "؛ العدد " + count);
    };
    tap.addEventListener("click", () => {
      count += 1;
      safeSet("rafiq-site-tasbih-count", String(count));
      render();
    });
    reset.addEventListener("click", () => {
      count = 0;
      safeSet("rafiq-site-tasbih-count", "0");
      render();
    });
    if (dhikrSelect) dhikrSelect.addEventListener("change", render);
    if (targetSelect) targetSelect.addEventListener("change", render);
    render();
  });

  const dialog = document.getElementById("image-dialog");
  if (dialog) {
    const dialogImage = dialog.querySelector("img");
    const closeButton = dialog.querySelector("[data-lightbox-close]");
    document.querySelectorAll("[data-lightbox]").forEach(button => {
      button.addEventListener("click", () => {
        const image = button.querySelector("img");
        if (!image || !dialogImage) return;
        dialogImage.src = image.currentSrc || image.src;
        dialogImage.alt = image.alt || "صورة من تطبيق رفيق المسلم";
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
        if (closeButton) closeButton.focus();
      });
    });
    if (closeButton) closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => { if (dialogImage) dialogImage.removeAttribute("src"); });
  }
})();