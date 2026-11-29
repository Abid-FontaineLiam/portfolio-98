(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- 2. Boutons Réduire / Agrandir des fenêtres ---- */
  let maximized = null;
  const setMax = (win, on) => {
    const btn = win.querySelector('[data-win="max"]');
    win.classList.toggle("is-max", on);
    document.body.classList.toggle("has-max", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Restaurer" : "Agrandir");
    if (on) {
      setMin(win, false);
      maximized = win;
      btn.focus();
    } else if (maximized === win) {
      maximized = null;
      win.scrollIntoView({ block: "nearest" });
      onScroll();
    }
  };
  const setMin = (win, on) => {
    const btn = win.querySelector('[data-win="min"]');
    win.classList.toggle("is-min", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Déplier" : "Réduire");
  };

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-win]");
    if (!btn) return;
    const win = btn.closest(".window");
    if (btn.dataset.win === "min") {
      if (win.classList.contains("is-max")) setMax(win, false);
      setMin(win, !win.classList.contains("is-min"));
    } else {
      if (maximized && maximized !== win) setMax(maximized, false);
      setMax(win, !win.classList.contains("is-max"));
    }
  });
  // Double-clic sur la barre de titre = agrandir / restaurer, comme sous Windows.
  document.addEventListener("dblclick", (e) => {
    const bar = e.target.closest("[data-titlebar]");
    if (!bar || e.target.closest("button")) return;
    const win = bar.closest(".window");
    if (maximized && maximized !== win) setMax(maximized, false);
    setMax(win, !win.classList.contains("is-max"));
  });

  /* ---- 3. Onglets ---- */
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) select(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
    select(tabs[0]); // sans JavaScript, tous les panneaux restent visibles
  });

  /* 
     Le plan actif est celui qui croise la « ligne de lecture » (milieu de
     l'écran) ; à défaut, le plus proche. Ses fenêtres s'ouvrent, celles
     des autres plans se ferment (animation CSS). Le bouton correspondant de la
     barre des tâches est enfoncé. 
  */
  const plans = [...document.querySelectorAll("[data-plan]")];
  const taskButtons = document.querySelectorAll("[data-task]");
  let activePlan = null;

  const activate = (plan) => {
    if (plan === activePlan) return;
    activePlan = plan;
    plans.forEach((p) => p.classList.toggle("is-active", p === plan));
    const stage = plan?.dataset.plan;
    taskButtons.forEach((b) => {
      const on = b.dataset.task === stage;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  };

  const updatePlans = () => {
    if (!plans.length) return;
    const taskbarHeight = document.querySelector(".taskbar")?.offsetHeight ?? 0;
    const line = (window.innerHeight - taskbarHeight) / 2; // milieu de la zone visible
    let best = null;
    let bestDistance = Infinity;
    for (const plan of plans) {
      const r = plan.getBoundingClientRect();
      const distance = r.top > line ? r.top - line : r.bottom < line ? line - r.bottom : 0;
      if (distance < bestDistance) {
        best = plan;
        bestDistance = distance;
      }
    }
    // Tout en bas de la page, le dernier plan peut ne jamais atteindre la ligne.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      best = plans[plans.length - 1];
    }
    activate(best);
  };

  if (reduceMotion) {
    // Mouvement réduit : toutes les fenêtres restent ouvertes.
    plans.forEach((p) => p.classList.add("is-active"));
  }

  // Le clavier ne doit jamais atterrir dans une fenêtre fermée.
  document.addEventListener("focusin", (e) => {
    const plan = e.target.closest?.("[data-plan]");
    if (plan && !plan.classList.contains("is-active") && !reduceMotion) activate(plan);
  });

  let ticking = false;
  const onScroll = () => {
    if (ticking || reduceMotion) return;
    ticking = true;
    requestAnimationFrame(() => {
      updatePlans();
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---- 4 bis. Défilement verrouillé : un cran de molette = un plan ----
     Chaque plan est centré dans la zone visible (au-dessus de la barre des tâches).
     Un plan plus haut que l'écran se lit d'abord normalement ; on ne passe au
     suivant qu'une fois son bord atteint. Les écrans tactiles gardent le
     défilement natif (voir le CSS : calage doux « proximity »). */
  const visibleHeight = () =>
    window.innerHeight - (document.querySelector(".taskbar")?.offsetHeight ?? 0);
  const EDGE = 4; // tolérance en pixels pour « bord atteint »
  let lockUntil = 0;

  const targetTop = (plan, direction) => {
    const r = plan.getBoundingClientRect();
    const vh = visibleHeight();
    let top = window.scrollY + r.top;
    if (r.height <= vh) top -= (vh - r.height) / 2; // centré
    else if (direction < 0) top += r.height - vh; // en remontant : on arrive par le bas
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(max, Math.round(top)));
  };

  const goTo = (plan, direction = 1) => {
    if (!plan) return;
    lockUntil = performance.now() + 750;
    activate(plan);
    window.scrollTo({ top: targetTop(plan, direction), behavior: reduceMotion ? "auto" : "smooth" });
  };

  // Le plan courant a-t-il encore du contenu caché dans cette direction ?
  const canScrollInside = (plan, direction) => {
    const r = plan.getBoundingClientRect();
    if (r.height <= visibleHeight() + EDGE) return false;
    return direction > 0 ? r.bottom > visibleHeight() + EDGE : r.top < -EDGE;
  };

  const step = (direction) => {
    const current = activePlan ?? plans[0];
    if (canScrollInside(current, direction)) return false; // laisser défiler normalement
    const next = plans[plans.indexOf(current) + direction];
    if (next) goTo(next, direction);
    return true;
  };

  const lockDisabled = () =>
    plans.length === 0 ||
    document.body.classList.contains("has-max") ||
    (startMenu && !startMenu.hidden);

  window.addEventListener("wheel", (e) => {
    if (lockDisabled() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const now = performance.now();
    if (now < lockUntil) {
      // Animation en cours ou inertie du pavé tactile : on absorbe le geste.
      e.preventDefault();
      lockUntil = Math.max(lockUntil, now + 140);
      return;
    }
    const direction = Math.sign(e.deltaY);
    if (!direction) return;
    if (step(direction)) e.preventDefault();
  }, { passive: false });

  const KEYS = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": 1 };
  document.addEventListener("keydown", (e) => {
    if (lockDisabled() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest("input, textarea, select, [contenteditable], [role=tablist], .playlist")) return;
    if (e.key === " " && e.target.closest("button, a")) return; // Espace active le bouton
    let direction = KEYS[e.key];
    if (e.key === " " && e.shiftKey) direction = -1;
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      goTo(e.key === "Home" ? plans[0] : plans[plans.length - 1], e.key === "Home" ? -1 : 1);
      return;
    }
    if (!direction) return;
    if (performance.now() < lockUntil) {
      e.preventDefault();
      return;
    }
    if (step(direction)) e.preventDefault();
  });

  // Liens internes (barre des tâches, menu Démarrer, boutons) : on centre le plan visé.
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href*="#"]');
    if (!link || link.origin !== location.origin || link.pathname !== location.pathname) return;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    const plan = target?.closest("[data-plan]");
    if (!plan) return;
    e.preventDefault();
    const from = activePlan ? plans.indexOf(activePlan) : 0;
    goTo(plan, plans.indexOf(plan) >= from ? 1 : -1);
    history.replaceState(null, "", link.hash);
  });

  // Arrivée directe sur une ancre (ex. /#projets) : centrer le plan.
  if (location.hash) {
    const plan = document.getElementById(decodeURIComponent(location.hash.slice(1)))?.closest("[data-plan]");
    if (plan) requestAnimationFrame(() => goTo(plan));
  }

  /* ---- 5. Menu Démarrer ---- */
  const startBtn = document.querySelector("[data-start]");
  const startMenu = document.getElementById("start-menu");
  const setOpen = (open) => {
    startBtn.setAttribute("aria-expanded", String(open));
    startMenu.hidden = !open;
    if (open) startMenu.querySelector("a")?.focus();
  };
  if (startBtn && startMenu) {
    startBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(startMenu.hidden);
    });
    startMenu.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("click", (e) => {
      if (!startMenu.hidden && !startMenu.contains(e.target)) setOpen(false);
    });
  }

  // Clic sur un lien de la barre des tâches ou du menu : on restaure d'abord une fenêtre agrandie.
  document.addEventListener("click", (e) => {
    if (maximized && e.target.closest(".taskbar a")) setMax(maximized, false);
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (startMenu && !startMenu.hidden) {
      setOpen(false);
      startBtn.focus();
    } else if (maximized) {
      setMax(maximized, false);
    }
  });

  /* ---- 6. Horloge ---- */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const tick = () => {
      const now = new Date();
      clock.textContent = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      clock.setAttribute("datetime", now.toISOString());
    };
    tick();
    setInterval(tick, 15000);
  }
})();
