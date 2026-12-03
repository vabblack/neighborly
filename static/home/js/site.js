(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 1. Mobile Navigation Drawer
  const header = document.querySelector('.lx-nav');
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.querySelector('#mobile-drawer');
  if (header && toggle) {
    const closeMenu = () => {
      toggle.setAttribute('aria-expanded', 'false');
      header.dataset.open = 'false';
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      header.dataset.open = String(!open);
    });
    drawer?.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  // 2. Footer Dark/Light Theme Switch (default: dark)
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    const syncThemeUi = (t) => {
      document.documentElement.dataset.theme = t;
      themeBtn.setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} theme`);
      themeBtn.querySelectorAll('i').forEach((el) => {
        el.dataset.on = String(el.dataset.themeOpt === t);
      });
    };
    const saved = localStorage.getItem('neighborly-theme');
    if (saved === 'light' || saved === 'dark') {
      syncThemeUi(saved);
    }
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('neighborly-theme', next);
      syncThemeUi(next);
    });
  }

  // 3. Counting Stats on Scroll
  const statsWrap = document.querySelector('[data-stats-grid]');
  if (statsWrap) {
    const nums = Array.from(statsWrap.querySelectorAll('[data-count-target]'));
    const animateStats = () => {
      nums.forEach((el) => {
        const target = parseFloat(el.dataset.countTarget || '0');
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        if (reduceMotion.matches) {
          el.textContent = `${prefix}${target.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
          return;
        }
        const t0 = performance.now();
        const tick = () => {
          const p = Math.min(1, (performance.now() - t0) / 1450);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = target * eased;
          el.textContent = `${prefix}${val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
          animateStats();
          obs.disconnect();
        }
      }, { threshold: 0.25 });
      io.observe(statsWrap);
    } else {
      animateStats();
    }
  }

  // 4. Interactive Services Accordion Tabs + Live WebGL Flow Diagram
  const svcRoot = document.querySelector('[data-svc-root]');
  if (svcRoot) {
    const tabs = Array.from(svcRoot.querySelectorAll('.lx-svc-tab'));
    const fieldEl = svcRoot.querySelector('#svc-field');
    const flowEl = svcRoot.querySelector('#svc-flow');
    const metricEl = svcRoot.querySelector('#svc-metric');
    const pointsEl = svcRoot.querySelector('#svc-points');

    const dotSvg = '<svg class="lx-dots" width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="2.4" r="1.5"/><circle cx="13.6" cy="8" r="1.5"/><circle cx="8" cy="13.6" r="1.5"/><circle cx="2.4" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.1"/></svg>';

    const activateSvc = (tab, { focus = false } = {}) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tab.focus();

      const flow = (tab.dataset.flow || '').split('|').filter(Boolean);
      const points = (tab.dataset.points || '').split('|').filter(Boolean);
      const metric = tab.dataset.metric || '';
      const field = tab.dataset.field || 'ember';

      if (flowEl) {
        flowEl.innerHTML = flow.map((node, i) => `
          <span class="lx-node"><i></i>${node}</span>
          ${i < flow.length - 1 ? `<span class="lx-wire" style="animation-delay:${i * 0.45}s"><b></b></span>` : ''}
        `).join('');
      }
      if (metricEl) metricEl.textContent = metric;
      if (pointsEl) {
        pointsEl.innerHTML = points.map((p) => `<li>${dotSvg}<span>${p}</span></li>`).join('');
      }
      if (fieldEl) {
        fieldEl.dispatchEvent(new CustomEvent('lx:setfield', { detail: { field } }));
      }
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activateSvc(tab));
      tab.addEventListener('keydown', (e) => {
        const dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1
          : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const next = tabs[(idx + dir + tabs.length) % tabs.length];
        activateSvc(next, { focus: true });
      });
    });
  }

  // 5. Interactive Process Timeline & Scrubber
  const procRoot = document.querySelector('[data-proc-root]');
  if (procRoot) {
    const steps = Array.from(procRoot.querySelectorAll('.lx-step'));
    const segs = Array.from(procRoot.querySelectorAll('.lx-tl-seg'));
    const tl = procRoot.querySelector('.lx-tl');
    const numEl = procRoot.querySelector('#proc-num');
    const leadEl = procRoot.querySelector('#proc-lead');
    const delivEl = procRoot.querySelector('#proc-deliverables');
    let active = 0;

    const checkSvg = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>';

    const setStep = (idx) => {
      active = Math.max(0, Math.min(steps.length - 1, idx));
      const step = steps[active];
      steps.forEach((s, i) => {
        s.dataset.on = String(i === active);
        s.setAttribute('aria-pressed', String(i === active));
      });
      segs.forEach((seg, i) => {
        seg.dataset.on = String(i === active);
        seg.dataset.done = String(i < active);
      });
      if (numEl) numEl.textContent = String(active + 1).padStart(2, '0');
      if (leadEl) leadEl.textContent = step.dataset.desc || '';
      if (delivEl) {
        const items = (step.dataset.deliverables || '').split('|').filter(Boolean);
        delivEl.innerHTML = items.map((d) => `<li>${checkSvg}${d}</li>`).join('');
      }
    };

    steps.forEach((step, idx) => {
      step.addEventListener('click', () => setStep(idx));
    });

    if (tl) {
      const scrub = (e) => {
        if (e.type === 'pointermove' && !(e.buttons & 1)) return;
        const r = tl.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width));
        setStep(Math.floor(ratio * steps.length));
      };
      tl.addEventListener('pointerdown', scrub);
      tl.addEventListener('pointermove', scrub);
    }
  }

  // 6. Illustrative Board Filter (All / Requests / Offers)
  const filterBtns = document.querySelectorAll('[data-board-filter]');
  const boardCards = document.querySelectorAll('[data-board-kind]');
  if (filterBtns.length && boardCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = btn.dataset.boardFilter;
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        boardCards.forEach((card) => {
          card.hidden = !(f === 'all' || card.dataset.boardKind === f);
        });
      });
    });
  }

  // 7. Quote Carousel (Indian neighborhood voices)
  const quoteRoot = document.querySelector('[data-quote-root]');
  if (quoteRoot) {
    const quotes = [
      { text: '“Neighborly saved me from booking a full Urban Company slot just to mount two teak bookshelves. My neighbour in Indiranagar brought his drill and asked only for filter coffee.”', name: 'Ananya Iyer', role: 'Member · Indiranagar, Bengaluru', initials: 'AI', bg: '#f6bd99' },
      { text: '“Knowing every member is verified by our society coordinator before the board opens makes all the difference for sharing pet care and senior pharmacy pickups.”', name: 'Rohan Kulkarni', role: 'Member · Koregaon Park, Pune', initials: 'RK', bg: '#99f6e4' },
      { text: '“I posted an offer to fix JioFiber mesh routers and printers—within two weeks I helped four families on our lane get back online without service callout fees.”', name: 'Kavya Nair', role: 'Member · Adyar, Chennai', initials: 'KN', bg: '#fde68a' },
    ];
    let qi = 0;
    const textEl = quoteRoot.querySelector('#quote-text');
    const nameEl = quoteRoot.querySelector('#quote-name');
    const roleEl = quoteRoot.querySelector('#quote-role');
    const avEl = quoteRoot.querySelector('#quote-avatar');
    const dots = Array.from(quoteRoot.querySelectorAll('.lx-dots-row button'));

    const renderQuote = (next) => {
      qi = (next + quotes.length) % quotes.length;
      const q = quotes[qi];
      if (textEl) textEl.textContent = q.text;
      if (nameEl) nameEl.textContent = q.name;
      if (roleEl) roleEl.textContent = q.role;
      if (avEl) {
        avEl.textContent = q.initials;
        avEl.style.background = q.bg;
      }
      dots.forEach((d, idx) => { d.dataset.on = String(idx === qi); });
    };

    quoteRoot.querySelector('#quote-prev')?.addEventListener('click', () => renderQuote(qi - 1));
    quoteRoot.querySelector('#quote-next')?.addEventListener('click', () => renderQuote(qi + 1));
    dots.forEach((d, idx) => d.addEventListener('click', () => renderQuote(idx)));
  }

  // 8. FAQ Accordion
  const faqItems = document.querySelectorAll('.lx-faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('button');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const wasOpen = item.dataset.on === 'true';
      faqItems.forEach((it) => {
        it.dataset.on = 'false';
        it.querySelector('button')?.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.dataset.on = 'true';
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // 9. Native Quick Jump Dialog (<dialog closedby="any">)
  const cmdDialog = document.getElementById('quick-finder-dialog');
  const cmdOpenBtns = document.querySelectorAll('[data-open-finder]');
  const cmdSearch = document.getElementById('finder-search-input');
  const cmdItems = Array.from(document.querySelectorAll('[data-finder-item]'));
  const cmdEmpty = document.getElementById('finder-empty');

  if (cmdDialog) {
    cmdOpenBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!cmdDialog.open) cmdDialog.showModal();
      });
    });
    cmdDialog.addEventListener('close', () => {
      cmdDialog.returnValue = '';
    });
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const r = cmdDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      cmdDialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
      cmdDialog.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e)) cmdDialog.close(); });
    }
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdDialog.open) cmdDialog.close();
        else cmdDialog.showModal();
      }
    });
    if (cmdSearch) {
      cmdSearch.addEventListener('input', () => {
        const q = cmdSearch.value.trim().toLowerCase();
        let shown = 0;
        cmdItems.forEach((item) => {
          const match = !q || item.textContent.toLowerCase().includes(q);
          item.hidden = !match;
          if (match) shown++;
        });
        if (cmdEmpty) cmdEmpty.hidden = shown > 0;
      });
    }
  }

  // 10. One-Click Demo Credential Login (/login/)
  const loginForm = document.getElementById('login-form');
  const demoBtns = document.querySelectorAll('[data-demo-user]');
  if (loginForm && demoBtns.length) {
    const userInput = loginForm.querySelector('#id_username');
    const passInput = loginForm.querySelector('#id_password');
    demoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (userInput) userInput.value = btn.dataset.demoUser || '';
        if (passInput) passInput.value = btn.dataset.demoPass || '';
        loginForm.requestSubmit ? loginForm.requestSubmit() : loginForm.submit();
      });
    });
  }
  // 11. Spotlight pointer glow on Bento & Portal cards
  document.querySelectorAll('.bento-card, .entry, .recent-card, .dashboard-stat-card, .dashboard-board-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // 12. Hero Guild Pill -> activates matching Services tab
  document.querySelectorAll('[data-pick-svc]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const idx = parseInt(chip.dataset.pickSvc || '0', 10);
      const tab = document.querySelectorAll('.lx-svc-tab')[idx];
      if (tab) tab.click();
    });
  });

  // 13. Live Client-Side Board Search (/member/services/ & /member/requests/)
  const boardSearch = document.querySelector('[data-board-search]');
  const boardEntries = Array.from(document.querySelectorAll('.entry-list .entry'));
  const boardSearchEmpty = document.getElementById('board-search-empty');
  if (boardSearch && boardEntries.length) {
    boardSearch.addEventListener('input', () => {
      const q = boardSearch.value.trim().toLowerCase();
      let shown = 0;
      boardEntries.forEach((entry) => {
        const match = !q || entry.textContent.toLowerCase().includes(q);
        entry.hidden = !match;
        if (match) shown++;
      });
      if (boardSearchEmpty) boardSearchEmpty.hidden = shown > 0;
    });
  }

  // 14. Show / Hide Password Toggle on auth forms
  document.querySelectorAll('.field input[type="password"]').forEach((input) => {
    const wrap = document.createElement('div');
    wrap.className = 'pwd-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pwd-toggle';
    btn.textContent = 'Show';
    btn.setAttribute('aria-label', 'Show password');
    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
    wrap.appendChild(btn);
  });
})();
