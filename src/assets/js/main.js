// Devrim Daşkıran — küçük, bağımlılıksız etkileşimler
(() => {
  "use strict";

  // Mobil menü
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("menu");
  if (toggle && menu) {
    const setOpen = (open) => {
      menu.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("open")) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (menu.classList.contains("open") && !e.target.closest(".nav")) setOpen(false);
    });
  }

  // Aktif menü bağlantısını vurgula (ana sayfa)
  const sections = [...document.querySelectorAll("main section[id]")];
  const links = [...document.querySelectorAll(".nav-links a")];
  if ("IntersectionObserver" in window && sections.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("active", a.getAttribute("href").endsWith("#" + en.target.id)));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
  }

  // Proje filtreleri
  const filters = document.querySelectorAll(".filter");
  filters.forEach((btn) =>
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      document.querySelectorAll(".projects-grid [data-category]").forEach((el) => {
        const match = f === "all" || el.dataset.category === f;
        if (el.hasAttribute("data-empty")) el.classList.toggle("show", f !== "all" && match);
        else el.classList.toggle("hidden", !match);
      });
    })
  );

  // Hafif giriş animasyonu
  const revealEls = document.querySelectorAll(".section-head, .card, .tl-item");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach((el) => {
      if (el.closest(".cv-page")) return;
      el.classList.add("reveal");
      ro.observe(el);
    });
  }

  // Fotoğraf galerisi: büyük görünüm (ok tuşları, Esc ve kaydırma ile gezilir)
  const shots = [...document.querySelectorAll("[data-gallery] a")];
  if (shots.length && typeof HTMLDialogElement === "function") {
    const dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Fotoğraf görüntüleyici");
    dlg.innerHTML = '<figure><img alt=""></figure><p class="lb-cap" aria-live="polite"></p><button type="button" class="lb-btn lb-prev" aria-label="Önceki">‹</button><button type="button" class="lb-btn lb-next" aria-label="Sonraki">›</button><button type="button" class="lb-btn lb-close" aria-label="Kapat">×</button>';
    document.body.append(dlg);
    const img = dlg.querySelector("img");
    let cur = 0;
    const show = (i) => {
      cur = (i + shots.length) % shots.length;
      const a = shots[cur];
      img.src = a.href;
      img.alt = a.querySelector("img").alt;
      const cap = a.parentElement.querySelector("figcaption");
      dlg.querySelector(".lb-cap").textContent = (cap ? cap.textContent + " " : "") + "(" + (cur + 1) + "/" + shots.length + ")";
    };
    shots.forEach((a, i) => a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); show(i); dlg.showModal();
    }));
    dlg.querySelector(".lb-prev").addEventListener("click", () => show(cur - 1));
    dlg.querySelector(".lb-next").addEventListener("click", () => show(cur + 1));
    dlg.querySelector(".lb-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target.tagName === "FIGURE" || e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "ArrowRight") show(cur + 1);
    });
    let x0 = null;
    dlg.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // CV yazdır
  document.querySelectorAll("[data-print]").forEach((b) => b.addEventListener("click", () => window.print()));

  // İletişim formu
  const form = document.getElementById("contact-form");
  if (form) {
    const status = form.querySelector(".form-status");
    const say = (msg, ok) => { status.textContent = msg; status.className = "form-status " + (ok ? "ok" : "err"); };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      let valid = true;
      form.querySelectorAll("[required]").forEach((f) => {
        const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value.trim()));
        f.setAttribute("aria-invalid", String(bad));
        if (bad) valid = false;
      });
      if (!valid) { say("Lütfen tüm alanları doğru şekilde doldurun.", false); form.querySelector('[aria-invalid="true"]').focus(); return; }

      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();

      if (form.dataset.mode === "endpoint") {
        try {
          const btn = form.querySelector('[type="submit"]');
          btn.disabled = true;
          const res = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
          btn.disabled = false;
          const data = await res.json().catch(() => ({}));
          if (!res.ok || String(data.success) === "false") throw new Error(data.message || "HTTP " + res.status);
          form.reset();
          say("Teşekkürler! Mesajınız iletildi.", true);
        } catch (err) {
          form.querySelector('[type="submit"]').disabled = false;
          console.warn("İletişim formu hatası:", err && err.message);
          say("Mesaj şu an gönderilemedi. Lütfen doğrudan e-posta ile ulaşın: " + form.dataset.email, false);
        }
        return;
      }
      const subject = encodeURIComponent("Web sitesi üzerinden mesaj — " + name);
      const body = encodeURIComponent(message + "\n\n—\n" + name + "\n" + email);
      window.location.href = "mailto:" + form.dataset.email + "?subject=" + subject + "&body=" + body;
      say("E-posta uygulamanız açılıyor. Açılmazsa doğrudan " + form.dataset.email + " adresine yazabilirsiniz.", true);
    });
  }
})();
