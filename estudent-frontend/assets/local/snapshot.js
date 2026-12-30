(function () {
  var root = document.documentElement;
  var params = null;
  try { params = new URLSearchParams(window.location.search); } catch (e) {}
  var requested = params ? params.get('theme') : null;
  var themeMode = (requested === 'light' || requested === 'dark') ? requested : 'auto';
  var effective = themeMode;
  if (effective !== 'light' && effective !== 'dark') {
    effective = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  root.setAttribute('data-theme', effective);

  var PALETTE_KEY = 'estudent.palette.v1';
  var PALETTES = [
    { id: 'etf-heritage', label: 'ETF Heritage (Default)', themeColor: '#240C11', sw: ['#AC2430', '#F2AF5B'] },
    { id: 'etf-patina', label: 'ETF Patina (Muted)', themeColor: '#1B1618', sw: ['#76333B', '#C4B37A'] },
    { id: 'emerald-console', label: 'Emerald Console', themeColor: '#0C1F1A', sw: ['#0B5D4E', '#E37A55'] },
    { id: 'nordic-slate', label: 'Nordic Slate', themeColor: '#151921', sw: ['#2B5B84', '#D68A6E'] },
    { id: 'oscilloscope', label: 'Oscilloscope', themeColor: '#0B141B', sw: ['#0A5D6E', '#F0A84B'] },
    { id: 'high-contrast', label: 'High Contrast (AAA)', themeColor: '#0A0E17', sw: ['#0B3D91', '#FFD452'] },
    { id: 'amethyst-dusk', label: 'Amethyst Dusk', themeColor: '#151021', sw: ['#7C55D6', '#E8BE76'] },
    { id: 'amber-foundry', label: 'Amber Foundry', themeColor: '#1B1510', sw: ['#D48236', '#6DC7B3'] },
    { id: 'cobalt-studio', label: 'Cobalt Studio', themeColor: '#0B1224', sw: ['#2B63E8', '#F58D80'] },
    { id: 'forest-moss', label: 'Forest Moss', themeColor: '#111A13', sw: ['#3E8E4E', '#E6A275'] },
    { id: 'monochrome-ink', label: 'Monochrome Ink', themeColor: '#111214', sw: ['#2F323A', '#F28472'] }
  ];
  function isKnownPalette(id) {
    return PALETTES.some(function (p) { return p.id === id; });
  }
  var requestedPalette = params ? params.get('palette') : null;
  var activePalette = 'etf-heritage';
  if (requestedPalette && isKnownPalette(requestedPalette)) {
    activePalette = requestedPalette;
  } else {
    try {
      var savedPal = window.localStorage.getItem(PALETTE_KEY);
      if (savedPal) {
        var parsedPal = savedPal.charAt(0) === '"' ? JSON.parse(savedPal) : savedPal;
        if (isKnownPalette(parsedPal)) activePalette = parsedPal;
      }
    } catch (e) {}
  }
  function applyPalette(id, persist) {
    if (!isKnownPalette(id)) id = 'etf-heritage';
    activePalette = id;
    root.setAttribute('data-palette', id);
    var metaTc = document.querySelector('meta[name="theme-color"]');
    var found = PALETTES.filter(function (p) { return p.id === id; })[0];
    if (metaTc && found) metaTc.setAttribute('content', found.themeColor);
    document.querySelectorAll('.palette-select').forEach(function (sel) {
      if (sel.value !== id) sel.value = id;
    });
    document.querySelectorAll('.palette-option-btn[data-palette-id]').forEach(function (optBtn) {
      var isCur = optBtn.getAttribute('data-palette-id') === id;
      optBtn.classList.toggle('active', isCur);
      optBtn.setAttribute('aria-checked', isCur ? 'true' : 'false');
      var chk = optBtn.querySelector('.palette-option-check');
      if (chk) chk.textContent = isCur ? '✓' : '';
    });
    document.querySelectorAll('.palette-toggle-btn').forEach(function (tb) {
      if (found) {
        tb.setAttribute('title', 'Палета боја: ' + found.label);
        tb.setAttribute('aria-label', 'Палета боја: ' + found.label);
      }
    });
    if (persist) {
      try { window.localStorage.setItem(PALETTE_KEY, JSON.stringify(id)); } catch (e) {}
      try { window.sessionStorage.setItem(PALETTE_KEY, JSON.stringify(id)); } catch (e) {}
      try {
        if (window.parent && window.parent !== window) {
          var slugNow = window.location.pathname.split('/').pop().replace(/\.html$/i, '');
          window.parent.postMessage({ type: 'estudent-snapshot', slug: slugNow, themeMode: themeMode, palette: activePalette }, '*');
        }
      } catch (e) {}
    }
  }
  applyPalette(activePalette, !!(requestedPalette && isKnownPalette(requestedPalette)));

  function setLogo(selector, lightFile, darkFile) {
    var img = document.querySelector(selector);
    if (!img) return;
    img.setAttribute('src', '../assets/img/instance/' + darkFile);
  }
  setLogo('img.logo.logo-desktop', 'logo.png', 'logo-dark.png');
  setLogo('img.logo.logo-mobile', 'logo-mobile.png', 'logo-mobile-dark.png');

  function withThemeMode(href) {
    if (!href) return href;
    try {
      var u = new URL(href, window.location.href);
      if (u.protocol === window.location.protocol && u.host === window.location.host && /\.html$/i.test(u.pathname)) {
        u.searchParams.set('theme', themeMode);
        u.searchParams.set('palette', activePalette);
        return u.href;
      }
    } catch (e) {}
    return href;
  }

  // Storage helpers (localStorage with sessionStorage fallback)
  function readStore(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (e) {}
    try {
      var sraw = window.sessionStorage.getItem(key);
      if (sraw !== null) return JSON.parse(sraw);
    } catch (e) {}
    return fallback;
  }
  function writeStore(key, val) {
    var json = JSON.stringify(val);
    try { window.localStorage.setItem(key, json); } catch (e) {}
    try { window.sessionStorage.setItem(key, json); } catch (e) {}
  }

  // Serbian Cyrillic <-> Latin search normalizer
  var CYR_MAP = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'ђ': 'dj', 'е': 'e', 'ж': 'z',
    'з': 'z', 'и': 'i', 'ј': 'j', 'к': 'k', 'л': 'l', 'љ': 'lj', 'м': 'm', 'н': 'n',
    'њ': 'nj', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'ћ': 'c', 'у': 'u',
    'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'c', 'џ': 'dz', 'ш': 's',
    'č': 'c', 'ć': 'c', 'š': 's', 'ž': 'z', 'đ': 'dj'
  };
  function normSr(str) {
    if (!str) return '';
    var s = String(str).toLowerCase();
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      out += CYR_MAP[ch] || ch;
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  function parseSrDate(str) {
    var m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(str || '');
    if (!m) return 0;
    return parseInt(m[3] + m[2] + m[1], 10);
  }

  function fmtSr(num) {
    return num.toFixed(2).replace('.', ',');
  }

  // Polite toast notification for unavailable prototype actions
  var toastEl = null;
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'app-toast';
      toastEl.className = 'app-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      toastEl.hidden = true;
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2600);
  }

  // Unread notices persistence & cross-page sync
  var UNREAD_KEY = 'estudent.notices.unread.v1';
  var DEFAULT_UNREAD = ['n1', 'n2', 'n3'];
  function getUnreadIds() {
    var stored = readStore(UNREAD_KEY, null);
    return Array.isArray(stored) ? stored : DEFAULT_UNREAD.slice();
  }
  function setUnreadIds(ids) {
    writeStore(UNREAD_KEY, ids);
    syncNoticeBadges(ids.length);
  }
  function noticePluralSr(n) {
    var mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'Ново обавештење';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'Нова обавештења';
    return 'Нових обавештења';
  }
  function syncNoticeBadges(count) {
    var safe = Math.max(0, count || 0);
    document.querySelectorAll('[data-notice-badge]').forEach(function (el) {
      el.textContent = String(safe);
      el.hidden = safe === 0;
    });
    var hp = document.querySelector('.home-priority');
    if (hp) {
      hp.setAttribute('data-new-notices', String(safe));
      var noticeCountEl = hp.querySelector('.notice-count-value');
      var noticeLabelEl = hp.querySelector('.feature-stat--notices .feature-stat-label');
      var noticeIndicator = hp.querySelector('.notice-indicator');
      if (noticeCountEl) noticeCountEl.textContent = String(safe);
      if (noticeLabelEl) noticeLabelEl.textContent = noticePluralSr(safe);
      if (noticeIndicator) noticeIndicator.classList.toggle('has-new', safe > 0);
    }
  }

  // Global Kebab Menu (A2) helpers
  function closeAllKebabMenus(returnFocusTo) {
    document.querySelectorAll('.kebab-menu:not([hidden])').forEach(function (m) {
      m.hidden = true;
    });
    document.querySelectorAll('.kebab-btn[aria-expanded="true"]').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
    });
    if (returnFocusTo && typeof returnFocusTo.focus === 'function') {
      returnFocusTo.focus();
    }
  }

  function getActionSubject(el, ownerBtn) {
    var subject = (el && el.getAttribute('data-subject') || '').trim();
    if (!subject && ownerBtn) subject = (ownerBtn.getAttribute('data-subject') || '').trim();
    if (!subject && el) {
      var hostRow = el.closest('tr');
      if (hostRow) {
        subject = (hostRow.getAttribute('data-name') || '').trim();
        if (!subject) {
          var nameCell = hostRow.querySelector('td.col-subject, td.wrap');
          if (nameCell) subject = nameCell.textContent.trim();
        }
      }
    }
    if (!subject && el) {
      var hostCard = el.closest('.card');
      if (hostCard) {
        subject = (hostCard.getAttribute('data-name') || '').trim();
        if (!subject) {
          var cardTitle = hostCard.querySelector('.card-field--title .card-value');
          if (cardTitle) subject = cardTitle.textContent.trim();
        }
      }
    }
    return subject;
  }

  // Global Escape handler for open kebab menus (A2)
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    var openMenu = document.querySelector('.kebab-menu:not([hidden])');
    if (!openMenu) return;
    var triggerBtn = (openMenu.parentElement && openMenu.parentElement.querySelector('.kebab-btn'))
      || document.querySelector('.kebab-btn[aria-expanded="true"]');
    closeAllKebabMenus(triggerBtn);
  });

  // Global click delegation
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var hasClosest = t && typeof t.closest === 'function';

    // Close open kebab menus when clicking outside
    if (!hasClosest || (!t.closest('.kebab-btn') && !t.closest('.kebab-menu'))) {
      if (document.querySelector('.kebab-menu:not([hidden])')) {
        closeAllKebabMenus();
      }
    }

    // A3: Global expandable row toggle
    var expandBtn = hasClosest ? t.closest('.row-expand-btn') : null;
    if (expandBtn) {
      var targetId = expandBtn.getAttribute('aria-controls');
      var detailRow = targetId ? document.getElementById(targetId) : null;
      if (detailRow) {
        var nextOpen = expandBtn.getAttribute('aria-expanded') !== 'true';
        expandBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        detailRow.hidden = !nextOpen;
      }
      return;
    }

    // Ispiti: click anywhere on card or table row to toggle its detailed view
    if (hasClosest && document.body && document.body.getAttribute('data-page') === 'ispiti') {
      var hasSel = window.getSelection && String(window.getSelection()).trim().length > 0;
      if (!hasSel && !t.closest('button, a, input, select, textarea, summary, .kebab-menu')) {
        var ispCard = t.closest('.card-list .card, .isp-cal-card');
        if (ispCard) {
          var cardDet = ispCard.querySelector(':scope > details.card-details') || ispCard.querySelector('details.card-details');
          if (cardDet) {
            cardDet.open = !cardDet.open;
            return;
          }
        }
        var ispRow = t.closest('tr.table-row-main');
        if (ispRow) {
          var rowExpBtn = ispRow.querySelector('.row-expand-btn');
          if (rowExpBtn) {
            rowExpBtn.click();
            return;
          }
        }
      }
    }

    // A2: Global kebab menu trigger
    var kebabBtn = hasClosest ? t.closest('.kebab-btn') : null;
    if (kebabBtn) {
      ev.preventDefault();
      var menu = null;
      var ctrlId = kebabBtn.getAttribute('aria-controls');
      if (ctrlId) menu = document.getElementById(ctrlId);
      if (!menu && kebabBtn.parentElement) menu = kebabBtn.parentElement.querySelector('.kebab-menu');
      if (!menu && kebabBtn.nextElementSibling && kebabBtn.nextElementSibling.classList.contains('kebab-menu')) {
        menu = kebabBtn.nextElementSibling;
      }
      var wasOpen = !!(menu && !menu.hidden);
      closeAllKebabMenus();
      if (menu && !wasOpen) {
        menu.hidden = false;
        kebabBtn.setAttribute('aria-expanded', 'true');
      }
      return;
    }

    // A2: Global kebab menu item
    var kebabItem = hasClosest ? t.closest('.kebab-item') : null;
    if (kebabItem) {
      var menuWrap = kebabItem.closest('.kebab-menu');
      var ownerBtn = (menuWrap && menuWrap.parentElement) ? menuWrap.parentElement.querySelector('.kebab-btn') : null;
      var itemAction = kebabItem.getAttribute('data-action');
      var subject = getActionSubject(kebabItem, ownerBtn);
      closeAllKebabMenus();
      if (itemAction === 'odjavi') {
        showToast(subject
          ? ('Одјава испита за „' + subject + '“ није доступна у локалном прототипу.')
          : 'Одјава испита није доступна у локалном прототипу.');
      } else if (itemAction === 'potvrdi') {
        showToast('Потврда изласка није доступна у локалном прототипу.');
      } else if (itemAction === 'aktivnosti') {
        showToast('Преглед активности није доступан у локалном прототипу.');
      }
      return;
    }

    var disabledCard = hasClosest ? t.closest('[aria-disabled="true"]') : null;
    if (disabledCard) {
      ev.preventDefault();
      showToast('Ова страница није доступна у локалном прототипу.');
      return;
    }
    var local = hasClosest ? t.closest('[data-local-href]') : null;
    if (local) {
      ev.preventDefault();
      var href = local.getAttribute('data-local-href');
      if (href) window.location.href = withThemeMode(href);
      return;
    }
    var unavailable = hasClosest ? t.closest('a[data-unavailable]') : null;
    if (unavailable) {
      ev.preventDefault();
      showToast('Ова страница није доступна у локалном прототипу.');
      return;
    }
    var directAction = hasClosest ? t.closest('[data-action="potvrdi"], [data-action="odjavi"], [data-action="aktivnosti"]') : null;
    if (directAction) {
      var da = directAction.getAttribute('data-action');
      var dSubj = getActionSubject(directAction, null);
      if (da === 'potvrdi') {
        showToast(dSubj
          ? ('Потврда изласка за „' + dSubj + '“ није доступна у локалном прототипу.')
          : 'Потврда изласка није доступна у локалном прототипу.');
      } else if (da === 'odjavi') {
        showToast(dSubj
          ? ('Одјава испита за „' + dSubj + '“ није доступна у локалном прототипу.')
          : 'Одјава испита није доступна у локалном прототипу.');
      } else if (da === 'aktivnosti') {
        showToast('Преглед активности није доступан у локалном прототипу.');
      }
      return;
    }
    var anchor = hasClosest ? t.closest('a[href]') : null;
    if (anchor && !anchor.target) {
      var raw = anchor.getAttribute('href') || '';
      if (!/^(https?:|mailto:|tel:|javascript:|#)/i.test(raw) && /\.html(?:[?#]|$)/i.test(raw)) {
        ev.preventDefault();
        window.location.href = withThemeMode(raw);
      }
    }
  });

  // Mobile account drawer (local prototype behaviour)
  var drawer = document.querySelector('.menu-mobile');
  var trigger = document.querySelector('.account-trigger');
  var backdrop = null;
  if (drawer && trigger) {
    backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.className = 'menu-backdrop';
    backdrop.setAttribute('aria-label', 'Затвори мени');
    backdrop.addEventListener('click', function () { closeDrawer(); });
    var topShell = document.querySelector('#app > .svelte-14954yl');
    if (topShell) topShell.appendChild(backdrop); else document.body.appendChild(backdrop);

    function openDrawer() {
      drawer.classList.add('open');
      drawer.removeAttribute('inert');
      drawer.setAttribute('aria-hidden', 'false');
      trigger.setAttribute('aria-expanded', 'true');
      backdrop.classList.add('open');
      var first = drawer.querySelector('a, button');
      if (first) first.focus();
    }
    function closeDrawer(returnFocus) {
      drawer.classList.remove('open');
      drawer.setAttribute('inert', '');
      drawer.setAttribute('aria-hidden', 'true');
      trigger.setAttribute('aria-expanded', 'false');
      backdrop.classList.remove('open');
      if (returnFocus) trigger.focus();
    }
    trigger.addEventListener('click', function () {
      if (drawer.classList.contains('open')) closeDrawer(); else openDrawer();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && drawer.classList.contains('open')) closeDrawer(true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1099 && drawer.classList.contains('open')) closeDrawer();
    });
  }

  // Password visibility toggle
  document.querySelectorAll('.password-input').forEach(function (wrap) {
    var input = wrap.querySelector('input');
    var btn = wrap.querySelector('.toggle');
    if (!input || !btn) return;
    btn.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.setAttribute('aria-label', show ? 'Сакриј лозинку' : 'Прикажи лозинку');
    });
  });

  // Login help collapsed on mobile by default
  var help = document.querySelector('details.login-help');
  if (help && window.matchMedia && window.matchMedia('(max-width: 768px)').matches) {
    help.removeAttribute('open');
  }

  // Visual segmented/tab toggles for the local static prototype
  function bindGroup(selector, activeClass) {
    var els = document.querySelectorAll(selector);
    els.forEach(function (el) {
      el.addEventListener('click', function () {
        var parent = el.parentElement;
        if (!parent) return;
        parent.querySelectorAll(selector).forEach(function (sib) {
          if (sib.parentElement !== parent) return;
          sib.classList.remove(activeClass);
          if (sib.hasAttribute('aria-pressed')) sib.setAttribute('aria-pressed', 'false');
          if (sib.hasAttribute('aria-selected')) sib.setAttribute('aria-selected', 'false');
        });
        el.classList.add(activeClass);
        if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', 'true');
        if (el.hasAttribute('aria-selected')) el.setAttribute('aria-selected', 'true');
      });
    });
  }
  bindGroup('.sort-btn', 'active');
  bindGroup('.chip', 'active');
  bindGroup('.tab-headers .tab-header', 'active');
  bindGroup('.tabs .tab', 'active');

  // Mobile day switcher for the schedule prototype
  var dayTabButtons = document.querySelectorAll('.day-tabs .day-tab');
  var dayColumns = document.querySelectorAll('.days .day-col');
  if (dayTabButtons.length && dayColumns.length) {
    function selectDay(index) {
      dayTabButtons.forEach(function (tab) {
        var on = tab.getAttribute('data-day') === index;
        tab.classList.toggle('active', on);
        tab.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      dayColumns.forEach(function (col) {
        col.classList.toggle('is-active', col.getAttribute('data-day') === index);
      });
    }
    dayTabButtons.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        selectDay(tab.getAttribute('data-day'));
      });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var next = dayTabButtons[(i + (e.key === 'ArrowRight' ? 1 : -1) + dayTabButtons.length) % dayTabButtons.length];
        next.focus();
        selectDay(next.getAttribute('data-day'));
      });
    });
  }

  // Homepage statuses & today's schedule
  var homePriority = document.querySelector('.home-priority');
  if (homePriority) {
    var statuses = {
      exams: homePriority.getAttribute('data-exam-open') === 'true',
      subjects: homePriority.getAttribute('data-subjects-open') === 'true'
    };
    homePriority.querySelectorAll('.card-status[data-status]').forEach(function (el) {
      el.hidden = !statuses[el.getAttribute('data-status')];
    });
  }
  var todaySchedule = document.querySelector('.today-schedule');
  if (todaySchedule) {
    var weekday = String(new Date().getDay());
    todaySchedule.querySelectorAll('.today-day').forEach(function (day) {
      var days = (day.getAttribute('data-weekday') || '').split(',');
      day.hidden = days.indexOf(weekday) === -1;
    });
  }

  // Grouped services: desktop sidebar navigation + mobile "Više" bottom sheet
  var SERVICE_GROUPS = [
    { title: 'Настава', items: [
      { label: 'Промена групе' },
      { label: 'Спискови' }
    ]},
    { title: 'Студије', items: [
      { label: 'Уписи' },
      { label: 'Завршни рад' },
      { label: 'Избор профила' },
      { label: 'ШВ 20' }
    ]},
    { title: 'Обавезе', items: [
      { label: 'Обавештења', href: 'obavestenja.html', badge: true, sheetOnly: true },
      { label: 'Испитни рокови', href: 'ispitni-rokovi.html' },
      { label: 'Активности' },
      { label: 'Обавезе' }
    ]},
    { title: 'Администрација', items: [
      { label: 'Уверења' },
      { label: 'Подаци о студенту' },
      { label: 'Молба' },
      { label: 'Дисциплинске мере' },
      { label: 'Историја рада' }
    ]},
    { title: 'Остало', items: [
      { label: 'Анкета' },
      { label: 'Избор делегата' },
      { label: 'MSDNAA' },
      { label: 'WebMail' }
    ]}
  ];

  var BELL_ICON = '<svg aria-hidden="true" class="fa-icon" height="16" viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>' +
    '<path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>';

  var BUG_ICON = '<svg class="bug-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M9.8 3.6 8.5 1.8M14.2 3.6l1.3-1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
    '<circle cx="12" cy="5.3" r="2.4" fill="currentColor"/>' +
    '<path d="M6.4 8.7 3.7 7.5M5.6 12.2H3.1M6.4 15.7l-2.7 1.2M17.6 8.7l2.7-1.2M18.4 12.2h2.5M17.6 15.7l2.7 1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
    '<path d="M12 7.4c-3.6 0-6.2 2.5-6.2 6.3 0 3.6 2.6 6.5 6.2 6.5s6.2-2.9 6.2-6.5c0-3.8-2.6-6.3-6.2-6.3Z" fill="currentColor"/>' +
    '<path d="M12 7.8v12.2" fill="none" stroke="var(--bug-detail, #fff)" stroke-width="1.5" stroke-linecap="round"/>' +
    '<circle cx="9" cy="11.4" r="1.4" fill="var(--bug-detail, #fff)"/>' +
    '<circle cx="15" cy="11.4" r="1.4" fill="var(--bug-detail, #fff)"/>' +
    '<circle cx="9.4" cy="16.2" r="1.3" fill="var(--bug-detail, #fff)"/>' +
    '<circle cx="14.6" cy="16.2" r="1.3" fill="var(--bug-detail, #fff)"/>' +
    '</svg>';

  function makeBugReportButton() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bn-bug-report';
    b.setAttribute('data-testid', 'bug-report');
    b.innerHTML = '<span class="bn-bug-badge" aria-hidden="true">' + BUG_ICON + '</span>' +
      '<span class="bn-bug-text"><span class="bn-bug-title">Пријави проблем</span><span class="bn-bug-sub">Bug report</span></span>';
    return b;
  }

  function makeServiceLink(item) {
    var a = document.createElement('a');
    a.className = 'bn-link';
    var span = document.createElement('span');
    span.textContent = item.label;
    a.appendChild(span);
    if (item.badge) {
      var badge = document.createElement('span');
      badge.className = 'bn-badge';
      badge.setAttribute('data-notice-badge', '');
      badge.hidden = true;
      a.appendChild(badge);
    }
    if (item.href) {
      a.href = item.href;
      a.setAttribute('data-local-href', item.href);
    } else {
      a.href = '#';
      a.setAttribute('data-unavailable', '1');
    }
    return a;
  }

  var currentFile = (window.location.pathname.split('/').pop() || 'dashboard.html').toLowerCase();

  var bottomNav = document.querySelector('.bottom-nav');
  if (bottomNav) {
    var moreBtn = bottomNav.querySelector('.bn-more') || bottomNav.querySelector('button.bn-item');
    if (moreBtn) {
      moreBtn.classList.add('bn-more');
      moreBtn.setAttribute('aria-haspopup', 'dialog');
      moreBtn.setAttribute('aria-controls', 'more-sheet');
      moreBtn.setAttribute('aria-expanded', 'false');
    }

    // Universal injection of Обавештења link into primary nav bar / sidebar
    if (!bottomNav.querySelector('[data-route="obavestenja"]')) {
      var ntfNav = document.createElement('a');
      ntfNav.className = 'bn-item svelte-15jig2y';
      ntfNav.setAttribute('data-route', 'obavestenja');
      ntfNav.setAttribute('data-testid', 'bottom-nav-item');
      ntfNav.href = 'obavestenja.html';
      ntfNav.innerHTML = BELL_ICON + ' <span class="bn-label svelte-15jig2y">Обавештења</span><span class="bn-badge" data-notice-badge hidden></span>';
      if (moreBtn) bottomNav.insertBefore(ntfNav, moreBtn);
      else bottomNav.appendChild(ntfNav);
    }

    var sidebarGroups = document.createElement('div');
    sidebarGroups.className = 'sidebar-groups';
    SERVICE_GROUPS.forEach(function (group) {
      var g = document.createElement('div');
      g.className = 'bn-group';
      var title = document.createElement('div');
      title.className = 'bn-group-title';
      title.textContent = group.title;
      g.appendChild(title);
      group.items.forEach(function (item) {
        if (item.sheetOnly) return;
        g.appendChild(makeServiceLink(item));
      });
      sidebarGroups.appendChild(g);
    });
    sidebarGroups.appendChild(makeBugReportButton());
    bottomNav.appendChild(sidebarGroups);

    var shell = document.querySelector('#app > .svelte-14954yl') || document.body;
    var sheetBackdrop = document.createElement('button');
    sheetBackdrop.type = 'button';
    sheetBackdrop.className = 'more-sheet-backdrop';
    sheetBackdrop.hidden = true;
    sheetBackdrop.setAttribute('aria-label', 'Затвори мени');

    var moreSheet = document.createElement('section');
    moreSheet.className = 'more-sheet';
    moreSheet.id = 'more-sheet';
    moreSheet.hidden = true;
    moreSheet.setAttribute('role', 'dialog');
    moreSheet.setAttribute('aria-modal', 'true');
    moreSheet.setAttribute('aria-labelledby', 'more-sheet-title');

    var sheetHead = document.createElement('div');
    sheetHead.className = 'more-sheet-head';
    var sheetTitle = document.createElement('h2');
    sheetTitle.id = 'more-sheet-title';
    sheetTitle.textContent = 'Више';
    var sheetClose = document.createElement('button');
    sheetClose.type = 'button';
    sheetClose.className = 'more-sheet-close';
    sheetClose.setAttribute('aria-label', 'Затвори мени');
    sheetClose.innerHTML = '&times;';
    sheetHead.appendChild(sheetTitle);
    sheetHead.appendChild(sheetClose);
    moreSheet.appendChild(sheetHead);

    var sheetBody = document.createElement('div');
    sheetBody.className = 'more-sheet-body';
    SERVICE_GROUPS.forEach(function (group) {
      var g = document.createElement('div');
      g.className = 'sheet-group';
      var title = document.createElement('div');
      title.className = 'sheet-group-title';
      title.textContent = group.title;
      g.appendChild(title);
      group.items.forEach(function (item) { g.appendChild(makeServiceLink(item)); });
      sheetBody.appendChild(g);
    });
    sheetBody.appendChild(makeBugReportButton());
    moreSheet.appendChild(sheetBody);
    shell.appendChild(sheetBackdrop);
    shell.appendChild(moreSheet);

    // Highlight active item across primary nav, sidebar groups, and More sheet
    document.querySelectorAll('.bottom-nav .bn-item, .bottom-nav .bn-link, .more-sheet .bn-link').forEach(function (link) {
      var rawHref = (link.getAttribute('href') || '').split('?')[0].toLowerCase();
      if (!rawHref || rawHref === '#') return;
      var on = rawHref === currentFile;
      link.classList.toggle('active', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (moreBtn) {
      var openMore = function () {
        sheetBackdrop.hidden = false;
        moreSheet.hidden = false;
        moreBtn.setAttribute('aria-expanded', 'true');
        document.documentElement.classList.add('more-sheet-open');
        sheetClose.focus();
      };
      var closeMore = function (returnFocus) {
        sheetBackdrop.hidden = true;
        moreSheet.hidden = true;
        moreBtn.setAttribute('aria-expanded', 'false');
        document.documentElement.classList.remove('more-sheet-open');
        if (returnFocus) moreBtn.focus();
      };
      moreBtn.addEventListener('click', function () {
        if (moreSheet.hidden) openMore(); else closeMore(true);
      });
      sheetBackdrop.addEventListener('click', function () { closeMore(true); });
      sheetClose.addEventListener('click', function () { closeMore(true); });
      document.addEventListener('keydown', function (ev) {
        if (moreSheet.hidden) return;
        if (ev.key === 'Escape') {
          closeMore(true);
          return;
        }
        if (ev.key !== 'Tab') return;
        var focusables = Array.prototype.slice.call(
          moreSheet.querySelectorAll('a[href], button:not([disabled])')
        );
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      });
      window.addEventListener('resize', function () {
        if (window.innerWidth > 1099 && !moreSheet.hidden) closeMore(false);
      });
    }
  }

  // Global Density Controller (A1 — runs on any page with .table-density)
  var TABLE_DENSITY_KEY = 'estudent.table.density.v1';
  var densityWrap = document.querySelector('.table-density');
  var densityBtns = Array.prototype.slice.call(document.querySelectorAll('.table-density-btn[data-table-density]'));
  var densityPage = document.querySelector('.page');

  function getTableDensity() {
    var parsed = readStore(TABLE_DENSITY_KEY, null);
    if (parsed === 'compact' || parsed === 'comfortable') return parsed;
    try {
      var raw = window.localStorage.getItem(TABLE_DENSITY_KEY);
      if (raw === 'compact' || raw === 'comfortable') return raw;
    } catch (e) {}
    try {
      var sraw = window.sessionStorage.getItem(TABLE_DENSITY_KEY);
      if (sraw === 'compact' || sraw === 'comfortable') return sraw;
    } catch (e) {}
    return 'compact';
  }

  function applyTableDensity(mode) {
    var safe = (mode === 'comfortable') ? 'comfortable' : 'compact';
    if (densityPage) densityPage.setAttribute('data-density', safe);
    densityBtns.forEach(function (btn) {
      var on = btn.getAttribute('data-table-density') === safe;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  if (densityWrap || densityBtns.length) {
    applyTableDensity(getTableDensity());
    densityBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-table-density') === 'comfortable' ? 'comfortable' : 'compact';
        writeStore(TABLE_DENSITY_KEY, mode);
        applyTableDensity(mode);
      });
    });
  }

  // Initial sync of unread notice badges across all pages
  syncNoticeBadges(getUnreadIds().length);
  window.addEventListener('storage', function (ev) {
    if (ev.key === UNREAD_KEY) syncNoticeBadges(getUnreadIds().length);
    if (ev.key === TABLE_DENSITY_KEY && (densityWrap || densityBtns.length)) {
      applyTableDensity(getTableDensity());
    }
  });

  // Page: Обавештења
  function initObavestenjaPage() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.ntf-item'));
    if (!items.length) return;
    var summaryEl = document.querySelector('[data-ntf-summary]');
    var markAllBtn = document.querySelector('[data-ntf-mark-all]');
    var unreadCountEl = document.querySelector('[data-ntf-unread-count]');
    var searchInput = document.querySelector('[data-ntf-search]');
    var emptyEl = document.querySelector('[data-ntf-empty]');
    var emptyTitleEl = document.querySelector('[data-ntf-empty-title]');
    var emptySubEl = document.querySelector('[data-ntf-empty-sub]');
    var resetBtn = document.querySelector('[data-ntf-reset]');
    var catBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ntf-cat]'));
    var statusBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ntf-status]'));

    var state = { cat: 'all', status: 'all', q: '' };
    var catCounts = { all: items.length };
    items.forEach(function (item) {
      var c = item.getAttribute('data-category');
      catCounts[c] = (catCounts[c] || 0) + 1;
    });
    Object.keys(catCounts).forEach(function (c) {
      var el = document.querySelector('[data-ntf-cat-count="' + c + '"]');
      if (el) el.textContent = String(catCounts[c]);
    });

    function syncReadUI() {
      var unreadIds = getUnreadIds();
      var unreadSet = {};
      unreadIds.forEach(function (id) { unreadSet[id] = true; });
      var unreadActual = 0;

      items.forEach(function (item) {
        var id = item.getAttribute('data-notice-id');
        var isRead = !unreadSet[id];
        if (!isRead) unreadActual++;
        item.setAttribute('data-read', isRead ? 'true' : 'false');
        var headToggle = item.querySelector('.ntf-item-head [data-ntf-toggle]');
        if (headToggle) {
          var lbl = isRead ? 'Непрочитано' : 'Прочитано';
          var aria = isRead ? 'Означи као непрочитано' : 'Означи као прочитано';
          var span = headToggle.querySelector('.ntf-toggle-label');
          if (span) span.textContent = lbl;
          headToggle.setAttribute('aria-label', aria);
          headToggle.setAttribute('title', aria);
        }
        var bodyToggle = item.querySelector('.ntf-body [data-ntf-toggle]');
        if (bodyToggle) {
          bodyToggle.textContent = isRead ? 'Означи као непрочитано' : 'Означи као прочитано';
        }
      });

      if (unreadCountEl) unreadCountEl.textContent = String(unreadActual);
      if (summaryEl) {
        if (unreadActual === 0) {
          summaryEl.textContent = 'Сва обавештења су прочитана (' + items.length + ')';
        } else {
          var word = (unreadActual % 10 === 1 && unreadActual % 100 !== 11)
            ? 'непрочитано'
            : ((unreadActual % 10 >= 2 && unreadActual % 10 <= 4 && (unreadActual % 100 < 12 || unreadActual % 100 > 14)) ? 'непрочитана' : 'непрочитаних');
          summaryEl.textContent = unreadActual + ' ' + word + ' од ' + items.length + ' обавештења';
        }
      }
      if (markAllBtn) markAllBtn.disabled = unreadActual === 0;
      syncNoticeBadges(unreadActual);
      applyFilter();
    }

    function applyFilter() {
      var qNorm = normSr(state.q);
      var visible = 0;
      items.forEach(function (item) {
        var matchCat = state.cat === 'all' || item.getAttribute('data-category') === state.cat;
        var matchStatus = state.status === 'all' || item.getAttribute('data-read') === 'false';
        var matchQuery = !qNorm || normSr(item.textContent).indexOf(qNorm) !== -1;
        var show = matchCat && matchStatus && matchQuery;
        item.hidden = !show;
        if (show) visible++;
      });
      if (emptyEl) {
        emptyEl.hidden = visible > 0;
        if (visible === 0 && emptyTitleEl && emptySubEl) {
          if (state.status === 'unread' && state.cat === 'all' && !qNorm) {
            emptyTitleEl.textContent = 'Нема непрочитаних обавештења.';
            emptySubEl.textContent = 'Сва обавештења су прегледана и означена као прочитана.';
          } else {
            emptyTitleEl.textContent = 'Нема обавештења за задате критеријуме.';
            emptySubEl.textContent = 'Покушајте са другом категоријом или упитом претраге.';
          }
        }
      }
    }

    function toggleRead(id, forceRead) {
      var ids = getUnreadIds().filter(function (x) { return x !== id; });
      var currentlyUnread = getUnreadIds().indexOf(id) !== -1;
      var nextUnread = (typeof forceRead === 'boolean') ? !forceRead : !currentlyUnread;
      if (nextUnread) ids.push(id);
      setUnreadIds(ids);
      syncReadUI();
    }

    items.forEach(function (item) {
      var id = item.getAttribute('data-notice-id');
      var trg = item.querySelector('.ntf-trigger');
      var body = item.querySelector('.ntf-body');
      if (trg && body) {
        trg.addEventListener('click', function () {
          var expand = trg.getAttribute('aria-expanded') !== 'true';
          trg.setAttribute('aria-expanded', expand ? 'true' : 'false');
          body.hidden = !expand;
          if (expand && item.getAttribute('data-read') === 'false') {
            toggleRead(id, true);
          }
        });
      }
      item.querySelectorAll('[data-ntf-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          toggleRead(id);
        });
      });
    });

    catBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.cat = btn.getAttribute('data-ntf-cat');
        catBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        applyFilter();
      });
    });

    statusBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.status = btn.getAttribute('data-ntf-status');
        statusBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.q = searchInput.value;
        applyFilter();
      });
    }

    if (markAllBtn) {
      markAllBtn.addEventListener('click', function () {
        setUnreadIds([]);
        syncReadUI();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.cat = 'all';
        state.status = 'all';
        state.q = '';
        if (searchInput) searchInput.value = '';
        catBtns.forEach(function (b) {
          var on = b.getAttribute('data-ntf-cat') === 'all';
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        statusBtns.forEach(function (b) {
          var on = b.getAttribute('data-ntf-status') === 'all';
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        applyFilter();
      });
    }

    syncReadUI();
  }

  // Page: Резултати испита
  function initRezultatiPage() {
    var page = document.querySelector('.page');
    if (!page) return;
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-rez-tab]'));
    var panels = {
      passed: document.querySelector('[data-rez-panel="passed"]'),
      external: document.querySelector('[data-rez-panel="external"]'),
      failed: document.querySelector('[data-rez-panel="failed"]')
    };
    if (!panels.passed || !panels.failed) return;

    var searchInput = document.querySelector('[data-rez-search]');
    var sessionSelect = document.querySelector('[data-rez-session]');
    var gradeSelect = document.querySelector('[data-rez-grade]');
    var sortSelect = document.querySelector('[data-rez-sort]');
    var resetBtn = document.querySelector('[data-rez-reset]');
    var distPills = Array.prototype.slice.call(document.querySelectorAll('[data-dist-grade]'));
    var footerBar = panels.passed.querySelector('.footer-bar');

    var PAGESIZE_KEY = 'estudent.rez.pageSize.v1';
    var storedPageSize = readStore(PAGESIZE_KEY, 10);
    var state = {
      tab: 'passed',
      q: '',
      session: 'all',
      grade: 'all',
      sort: 'date-desc',
      pageSize: (storedPageSize === 'all' || storedPageSize === 25) ? storedPageSize : 10,
      shown: { passed: 10, failed: 10 }
    };
    state.shown.passed = state.pageSize === 'all' ? 999 : state.pageSize;
    state.shown.failed = state.pageSize === 'all' ? 999 : state.pageSize;

    // Ensure all 6 sort keys (asc & desc) exist in sortSelect
    var ALL_SORT_OPTIONS = [
      { value: 'date-desc', label: 'Датум: најновије' },
      { value: 'date-asc', label: 'Датум: најстарије' },
      { value: 'grade-desc', label: 'Оцена: опадајуће' },
      { value: 'grade-asc', label: 'Оцена: растуће' },
      { value: 'name-asc', label: 'Назив: А–Ш' },
      { value: 'name-desc', label: 'Назив: Ш–А' },
      { value: 'points-desc', label: 'Поени: опадајуће' },
      { value: 'points-asc', label: 'Поени: растуће' },
      { value: 'ects-desc', label: 'ЕСПБ: опадајуће' },
      { value: 'ects-asc', label: 'ЕСПБ: растуће' },
      { value: 'session-desc', label: 'Рок: најновије' },
      { value: 'session-asc', label: 'Рок: најстарије' }
    ];
    if (sortSelect) {
      var existingSortOpts = {};
      Array.prototype.slice.call(sortSelect.options).forEach(function (o) {
        existingSortOpts[o.value] = true;
      });
      ALL_SORT_OPTIONS.forEach(function (def) {
        if (existingSortOpts[def.value]) return;
        var opt = document.createElement('option');
        opt.value = def.value;
        opt.textContent = def.label;
        sortSelect.appendChild(opt);
      });
    }

    function setupPanelData(kind) {
      var panel = panels[kind];
      var tc = panel.querySelector('.table-container');
      var table = tc ? tc.querySelector('table.simple-table') : null;
      var tbody = table ? table.querySelector('tbody') : null;
      var cardList = tc ? tc.querySelector('.card-list') : null;
      if (!tc || !table || !tbody) return null;

      var ths = Array.prototype.slice.call(table.querySelectorAll('thead th'));
      var trs = Array.prototype.slice.call(tbody.querySelectorAll('tr.table-row-main'));
      var cards = cardList ? Array.prototype.slice.call(cardList.querySelectorAll('.card')) : [];

      var cardByIdx = {};
      cards.forEach(function (card, i) {
        var cIdx = card.getAttribute('data-row-idx');
        var key = cIdx !== null ? cIdx : String(i);
        cardByIdx[key] = card;
      });

      // Bind native sortable header buttons (.th-sort-btn[data-sort-key])
      var sortBtns = Array.prototype.slice.call(table.querySelectorAll('thead th.sortable .th-sort-btn[data-sort-key]'));
      sortBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-sort-key');
          if (!key) return;
          var cur = state.sort;
          var next;
          if (cur === key + '-desc') {
            next = key + '-asc';
          } else if (cur === key + '-asc') {
            next = key + '-desc';
          } else {
            next = (key === 'name') ? 'name-asc' : (key + '-desc');
          }
          state.sort = next;
          if (sortSelect) sortSelect.value = next;
          updateAll();
        });
      });

      var items = trs.map(function (tr, i) {
        var idxAttr = tr.getAttribute('data-row-idx');
        var idx = idxAttr !== null ? parseInt(idxAttr, 10) : i;
        if (isNaN(idx)) idx = i;
        var card = (idxAttr !== null && cardByIdx[idxAttr]) ? cardByIdx[idxAttr] : (cards[i] || null);

        var expBtn = tr.querySelector('.row-expand-btn');
        var detailRow = null;
        if (expBtn) {
          var detId = expBtn.getAttribute('aria-controls');
          if (detId) detailRow = document.getElementById(detId);
        }

        var code = (tr.getAttribute('data-code') || '').trim();
        var name = (tr.getAttribute('data-name') || '').trim();
        var gradeRaw = (tr.getAttribute('data-grade') || '').trim().toLowerCase();
        var gradeKey = (gradeRaw === '10' || gradeRaw === '9' || gradeRaw === '8' || gradeRaw === '7' || gradeRaw === '6' || gradeRaw === '5' || gradeRaw === 'ni')
          ? gradeRaw
          : (gradeRaw === '' ? 'ni' : gradeRaw);
        var gradeNum = (gradeKey === 'ni') ? 0 : (parseInt(gradeKey, 10) || 0);
        var pointsAttr = (tr.getAttribute('data-points') || '').trim();
        var pointsVal = pointsAttr === '' ? -1 : parseFloat(pointsAttr.replace(',', '.'));
        if (isNaN(pointsVal)) pointsVal = -1;
        var ectsAttr = (tr.getAttribute('data-ects') || '').trim();
        var ectsVal = ectsAttr === '' ? 0 : (parseFloat(ectsAttr.replace(',', '.')) || 0);
        var session = (tr.getAttribute('data-session') || '').trim();
        var dateAttr = (tr.getAttribute('data-date') || '').trim();
        var dateTs = /^\d{8}$/.test(dateAttr) ? parseInt(dateAttr, 10) : parseSrDate(dateAttr);
        var signed = (tr.getAttribute('data-signed') || '').trim();
        var gradeSearch = gradeKey === 'ni' ? 'ni н.и.' : gradeKey;

        return {
          idx: idx,
          tr: tr,
          expBtn: expBtn,
          detailRow: detailRow,
          card: card,
          code: code,
          name: name,
          gradeKey: gradeKey,
          gradeNum: gradeNum,
          points: pointsVal,
          ects: ectsVal,
          session: session,
          year: (session.split(' ')[0] || ''),
          dateTs: dateTs,
          signed: signed,
          haystack: normSr(code + ' ' + name + ' ' + session + ' ' + signed + ' ' + gradeSearch)
        };
      });

      // Empty filter message inside panel
      var emptyBox = document.createElement('div');
      emptyBox.className = 'state-empty rez-table-empty';
      emptyBox.hidden = true;
      emptyBox.setAttribute('role', 'status');
      emptyBox.innerHTML = '<p class="state-empty-title">Нема резултата за изабране филтере.</p><p class="state-empty-sub">Покушајте са другом претрагом, оценом или испитним роком.</p>';
      tc.appendChild(emptyBox);

      // Pagination bar
      var pag = document.createElement('div');
      pag.className = 'rez-pagination';
      pag.innerHTML =
        '<span class="rez-page-info" aria-live="polite"></span>' +
        '<button type="button" class="btn svelte-1y20w01 btn-default btn-small rez-load-more"></button>' +
        '<div class="rez-page-sizes" role="group" aria-label="Број ставки по страници">' +
          '<button type="button" class="rez-page-btn" data-ps="10">10</button>' +
          '<button type="button" class="rez-page-btn" data-ps="25">25</button>' +
          '<button type="button" class="rez-page-btn" data-ps="all">Све</button>' +
        '</div>';
      tc.parentNode.insertBefore(pag, tc.nextSibling);

      var loadMoreBtn = pag.querySelector('.rez-load-more');
      var psBtns = Array.prototype.slice.call(pag.querySelectorAll('.rez-page-btn'));
      loadMoreBtn.addEventListener('click', function () {
        var step = (typeof state.pageSize === 'number') ? state.pageSize : 10;
        state.shown[kind] += step;
        updateAll();
      });
      psBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-ps');
          state.pageSize = (v === 'all') ? 'all' : parseInt(v, 10);
          writeStore(PAGESIZE_KEY, state.pageSize);
          state.shown.passed = state.pageSize === 'all' ? 999 : state.pageSize;
          state.shown.failed = state.pageSize === 'all' ? 999 : state.pageSize;
          updateAll();
        });
      });

      return { kind: kind, panel: panel, table: table, tbody: tbody, cardList: cardList, ths: ths, items: items, emptyBox: emptyBox, pag: pag };
    }

    var dsPassed = setupPanelData('passed');
    var dsFailed = setupPanelData('failed');
    if (!dsPassed || !dsFailed) return;

    // Populate specific session options
    if (sessionSelect) {
      var existingSessionOpts = {};
      Array.prototype.slice.call(sessionSelect.options).forEach(function (o) {
        existingSessionOpts[o.value] = true;
      });
      var seenSessions = {};
      dsPassed.items.concat(dsFailed.items).forEach(function (it) {
        if (it.session) seenSessions[it.session] = true;
      });
      Object.keys(seenSessions).sort().reverse().forEach(function (s) {
        var val = 'session:' + s;
        if (existingSessionOpts[val]) return;
        var opt = document.createElement('option');
        opt.value = val;
        opt.textContent = s;
        sessionSelect.appendChild(opt);
      });
    }

    function filterAndSort(ds) {
      var qNorm = normSr(state.q);
      var filtered = ds.items.filter(function (it) {
        if (qNorm && it.haystack.indexOf(qNorm) === -1) return false;
        if (state.session !== 'all') {
          if (state.session.indexOf('year:') === 0 && it.year !== state.session.slice(5)) return false;
          if (state.session.indexOf('session:') === 0 && it.session !== state.session.slice(8)) return false;
        }
        if (state.grade !== 'all' && it.gradeKey !== state.grade) return false;
        return true;
      });

      var sortKey = state.sort;
      filtered.sort(function (a, b) {
        if (sortKey === 'date-asc') return a.dateTs - b.dateTs || a.idx - b.idx;
        if (sortKey === 'date-desc') return b.dateTs - a.dateTs || a.idx - b.idx;
        if (sortKey === 'grade-desc') return b.gradeNum - a.gradeNum || b.dateTs - a.dateTs || a.idx - b.idx;
        if (sortKey === 'grade-asc') return a.gradeNum - b.gradeNum || b.dateTs - a.dateTs || a.idx - b.idx;
        if (sortKey === 'name-asc') return a.name.localeCompare(b.name, 'sr') || a.idx - b.idx;
        if (sortKey === 'name-desc') return b.name.localeCompare(a.name, 'sr') || a.idx - b.idx;
        if (sortKey === 'points-desc') return b.points - a.points || b.dateTs - a.dateTs || a.idx - b.idx;
        if (sortKey === 'points-asc') {
          if (a.points === -1 && b.points !== -1) return 1;
          if (b.points === -1 && a.points !== -1) return -1;
          return a.points - b.points || b.dateTs - a.dateTs || a.idx - b.idx;
        }
        if (sortKey === 'ects-desc') return b.ects - a.ects || b.dateTs - a.dateTs || a.idx - b.idx;
        if (sortKey === 'ects-asc') return a.ects - b.ects || b.dateTs - a.dateTs || a.idx - b.idx;
        if (sortKey === 'session-desc') return b.dateTs - a.dateTs || b.session.localeCompare(a.session, 'sr') || a.idx - b.idx;
        if (sortKey === 'session-asc') return a.dateTs - b.dateTs || a.session.localeCompare(b.session, 'sr') || a.idx - b.idx;
        return a.idx - b.idx;
      });

      // Reorder DOM nodes in tbody and cardList to match sorted filtered order
      var matchedSet = {};
      var shownCap = (state.pageSize === 'all') ? filtered.length : Math.min(filtered.length, state.shown[ds.kind]);
      filtered.forEach(function (it, pos) {
        matchedSet[it.idx] = true;
        var vis = pos < shownCap;
        it.tr.hidden = !vis;
        if (!vis) {
          if (it.detailRow) it.detailRow.hidden = true;
          if (it.expBtn) it.expBtn.setAttribute('aria-expanded', 'false');
        }
        ds.tbody.appendChild(it.tr);
        if (it.detailRow) ds.tbody.appendChild(it.detailRow);
        if (it.card && ds.cardList) {
          it.card.hidden = !vis;
          ds.cardList.appendChild(it.card);
        }
      });
      ds.items.forEach(function (it) {
        if (!matchedSet[it.idx]) {
          it.tr.hidden = true;
          if (it.detailRow) it.detailRow.hidden = true;
          if (it.expBtn) it.expBtn.setAttribute('aria-expanded', 'false');
          if (it.card) it.card.hidden = true;
        }
      });

      ds.emptyBox.hidden = filtered.length > 0;
      ds.table.hidden = filtered.length === 0;
      if (ds.cardList) ds.cardList.hidden = filtered.length === 0;

      // Update sortable header indicators
      ds.ths.forEach(function (th) {
        var btn = th.querySelector('.th-sort-btn[data-sort-key]');
        var sk = btn ? btn.getAttribute('data-sort-key') : th.getAttribute('data-sort-key');
        if (!sk) return;
        th.classList.remove('sort-asc', 'sort-desc');
        if (sortKey === sk + '-asc') {
          th.classList.add('sort-asc');
          th.setAttribute('aria-sort', 'ascending');
        } else if (sortKey === sk + '-desc') {
          th.classList.add('sort-desc');
          th.setAttribute('aria-sort', 'descending');
        } else {
          th.removeAttribute('aria-sort');
        }
      });

      // Update pagination bar
      var info = ds.pag.querySelector('.rez-page-info');
      var loadMore = ds.pag.querySelector('.rez-load-more');
      var remaining = filtered.length - shownCap;
      if (filtered.length === 0) {
        ds.pag.hidden = true;
      } else {
        ds.pag.hidden = false;
        info.textContent = 'Приказано 1–' + shownCap + ' од ' + filtered.length;
        if (remaining > 0) {
          var step = Math.min(remaining, typeof state.pageSize === 'number' ? state.pageSize : remaining);
          loadMore.hidden = false;
          loadMore.textContent = 'Прикажи још (+' + step + ')';
        } else {
          loadMore.hidden = true;
        }
      }
      ds.pag.querySelectorAll('.rez-page-btn').forEach(function (b) {
        var on = String(state.pageSize) === b.getAttribute('data-ps');
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      return filtered;
    }

    function updateAll() {
      var fp = filterAndSort(dsPassed);
      var ff = filterAndSort(dsFailed);

      // Tab counts
      var cP = document.querySelector('[data-tab-count="passed"]');
      var cF = document.querySelector('[data-tab-count="failed"]');
      var cA = document.querySelector('[data-tab-count="all"]');
      if (cP) cP.textContent = String(fp.length);
      if (cF) cF.textContent = String(ff.length);
      if (cA) cA.textContent = String(fp.length + ff.length);

      // Panel visibility
      panels.passed.hidden = !(state.tab === 'passed' || state.tab === 'all');
      panels.failed.hidden = !(state.tab === 'failed' || state.tab === 'all');
      if (panels.external) panels.external.hidden = !(state.tab === 'external' || state.tab === 'all');

      // Filtered footer bar on passed exams
      if (footerBar) {
        var strongs = footerBar.querySelectorAll('strong');
        if (strongs.length >= 2) {
          var sumG = 0, sumE = 0;
          fp.forEach(function (it) { sumG += it.gradeNum; sumE += it.ects; });
          strongs[0].textContent = fp.length ? fmtSr(sumG / fp.length) : '—';
          strongs[1].textContent = fmtSr(sumE);
        }
      }

      // Reset button & grade dist pill states
      var hasFilter = !!(state.q.trim() || state.session !== 'all' || state.grade !== 'all' || state.sort !== 'date-desc');
      if (resetBtn) resetBtn.hidden = !hasFilter;
      distPills.forEach(function (p) {
        p.setAttribute('aria-pressed', p.getAttribute('data-dist-grade') === state.grade ? 'true' : 'false');
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.tab = tab.getAttribute('data-rez-tab');
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        updateAll();
      });
    });

    if (searchInput) searchInput.addEventListener('input', function () { state.q = searchInput.value; updateAll(); });
    if (sessionSelect) sessionSelect.addEventListener('change', function () { state.session = sessionSelect.value; updateAll(); });
    if (gradeSelect) gradeSelect.addEventListener('change', function () { state.grade = gradeSelect.value; updateAll(); });
    if (sortSelect) sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; updateAll(); });

    distPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var g = pill.getAttribute('data-dist-grade');
        state.grade = (state.grade === g) ? 'all' : g;
        if (gradeSelect) gradeSelect.value = state.grade;
        if (state.tab !== 'passed' && state.tab !== 'all') {
          state.tab = 'passed';
          tabs.forEach(function (t) {
            var on = t.getAttribute('data-rez-tab') === 'passed';
            t.classList.toggle('active', on);
            t.setAttribute('aria-selected', on ? 'true' : 'false');
          });
        }
        updateAll();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.q = '';
        state.session = 'all';
        state.grade = 'all';
        state.sort = 'date-desc';
        if (searchInput) searchInput.value = '';
        if (sessionSelect) sessionSelect.value = 'all';
        if (gradeSelect) gradeSelect.value = 'all';
        if (sortSelect) sortSelect.value = 'date-desc';
        updateAll();
      });
    }

    updateAll();

    // PDF export buttons for Passed Exams & Currently Filtered Results
    function buildResultsPdf(itemList, docTitle, summaryMeta) {
      var W = 2200;
      var H = 1556;
      var M = 84;
      var contentW = W - M * 2;
      var fontStack = '"IBM Plex Sans", "Segoe UI", system-ui, Arial, sans-serif';

      var userEl = document.querySelector('.menu-mobile .username, .user-menu-trigger');
      var studentId = userEl ? userEl.textContent.replace(/[▾\s]+/g, ' ').trim() : 'np240318d';
      var now = new Date();
      var pad2 = function (n) { return String(n).padStart(2, '0'); };
      var exportedAt = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear() + '. ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());

      function fmtDateIso8(d8) {
        var s = String(d8 || '');
        if (/^\d{8}$/.test(s)) return s.slice(6, 8) + '.' + s.slice(4, 6) + '.' + s.slice(0, 4) + '.';
        return s || '—';
      }
      function fmtEcts(v) {
        if (!v || v <= 0) return '—';
        return v.toFixed(2).replace('.', ',');
      }
      function wrapTxt(ctx, text, maxW) {
        var str = String(text || '').trim();
        if (!str) return ['—'];
        var words = str.split(/\s+/);
        var lines = [], cur = '';
        for (var i = 0; i < words.length; i++) {
          var w = words[i];
          var cand = cur ? (cur + ' ' + w) : w;
          if (ctx.measureText(cand).width <= maxW) cur = cand;
          else { if (cur) lines.push(cur); cur = w; }
        }
        if (cur) lines.push(cur);
        return lines.length ? lines : ['—'];
      }

      var cols = [
        { key: 'num', label: '#', w: 56, align: 'center' },
        { key: 'code', label: 'Шифра', w: 170, align: 'left' },
        { key: 'name', label: 'Предмет', w: 480, align: 'left' },
        { key: 'points', label: 'Поени', w: 110, align: 'center' },
        { key: 'grade', label: 'Оцена', w: 115, align: 'center' },
        { key: 'ects', label: 'ЕСПБ', w: 110, align: 'center' },
        { key: 'session', label: 'Рок', w: 300, align: 'left' },
        { key: 'date', label: 'Датум', w: 175, align: 'center' },
        { key: 'signed', label: 'Потписао', w: 516, align: 'left' }
      ];
      var sumW = cols.reduce(function (a, c) { return a + c.w; }, 0);
      cols[cols.length - 1].w += (contentW - sumW);

      var mCanvas = document.createElement('canvas');
      mCanvas.width = W;
      mCanvas.height = H;
      var mctx = mCanvas.getContext('2d');

      var rowsData = itemList.map(function (it, idx) {
        var gLabel = it.gradeKey === 'ni' ? 'Н.И.' : String(it.gradeNum || it.gradeKey || '—');
        var vals = {
          num: String(idx + 1),
          code: it.code || '—',
          name: it.name || '—',
          points: (it.points >= 0) ? String(it.points) : '—',
          grade: gLabel,
          ects: fmtEcts(it.ects),
          session: it.session || '—',
          date: fmtDateIso8(it.tr ? it.tr.getAttribute('data-date') : ''),
          signed: it.signed || '—'
        };
        var wrapped = {};
        var maxLines = 1;
        cols.forEach(function (col) {
          mctx.font = (col.key === 'name' || col.key === 'grade') ? ('600 22px ' + fontStack) : ('400 21px ' + fontStack);
          wrapped[col.key] = wrapTxt(mctx, vals[col.key], col.w - 20);
          if (wrapped[col.key].length > maxLines) maxLines = wrapped[col.key].length;
        });
        return { it: it, vals: vals, wrapped: wrapped, height: Math.max(58, maxLines * 29 + 24) };
      });

      var headerBandH = 192;
      var tableHeadH = 54;
      var footerH = 70;
      var maxTableY = H - M - footerH;

      var pageGroups = [];
      var curGroup = [];
      var curY = M + headerBandH + tableHeadH;
      rowsData.forEach(function (rd) {
        if (curGroup.length > 0 && curY + rd.height > maxTableY) {
          pageGroups.push(curGroup);
          curGroup = [];
          curY = M + headerBandH + tableHeadH;
        }
        curGroup.push(rd);
        curY += rd.height;
      });
      if (curGroup.length > 0 || pageGroups.length === 0) pageGroups.push(curGroup);

      var gradeColors = {
        '10': { bg: '#FFF0CF', bd: '#DFC27D', fg: '#5E4108' },
        '9':  { bg: '#E3F2EA', bd: '#A5D0BA', fg: '#124A2F' },
        '8':  { bg: '#F9E9EB', bd: '#E4B2B8', fg: '#821A24' },
        '7':  { bg: '#F6EFE0', bd: '#D8C69A', fg: '#63501E' },
        '6':  { bg: '#EFECEB', bd: '#CCC5C7', fg: '#4D484A' },
        '5':  { bg: '#FCECE9', bd: '#EAB9B0', fg: '#851D10' },
        'ni': { bg: '#EFECEB', bd: '#D2CCCE', fg: '#595255' }
      };

      var renderedPages = pageGroups.map(function (group, pIdx) {
        var canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext('2d');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#8D1B26';
        ctx.fillRect(0, 0, W, 22);
        ctx.fillStyle = '#B3A368';
        ctx.fillRect(0, 22, W, 5);

        var y = M;
        ctx.fillStyle = '#6B585D';
        ctx.font = '600 21px ' + fontStack;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('ЕЛЕКТРОТЕХНИЧКИ ФАКУЛТЕТ УНИВЕРЗИТЕТА У БЕОГРАДУ · еСТУДЕНТ', M, y);

        y += 34;
        ctx.fillStyle = '#211417';
        ctx.font = '600 42px ' + fontStack;
        ctx.fillText(docTitle, M, y);

        y += 58;
        ctx.fillStyle = '#544146';
        ctx.font = '400 21px ' + fontStack;
        ctx.fillText('Студент: ' + studentId + '   ·   ' + summaryMeta + '   ·   Датум извоза: ' + exportedAt, M, y);

        var tblTop = M + headerBandH;
        ctx.fillStyle = '#E4D8D4';
        ctx.fillRect(M, tblTop - 16, contentW, 2);

        // Table header
        ctx.fillStyle = '#240C11';
        ctx.fillRect(M, tblTop, contentW, tableHeadH);
        ctx.fillStyle = '#FAF3F0';
        ctx.font = '600 20px ' + fontStack;
        ctx.textBaseline = 'middle';
        var x = M;
        cols.forEach(function (col) {
          ctx.textAlign = col.align === 'center' ? 'center' : 'left';
          var tx = col.align === 'center' ? (x + col.w / 2) : (x + 11);
          ctx.fillText(col.label.toUpperCase(), tx, tblTop + tableHeadH / 2 + 1);
          x += col.w;
        });

        var ry = tblTop + tableHeadH;
        group.forEach(function (rd, rIdx) {
          var rh = rd.height;
          ctx.fillStyle = (rIdx % 2 === 1) ? '#FAF7F5' : '#FFFFFF';
          ctx.fillRect(M, ry, contentW, rh);
          ctx.fillStyle = '#DDD3CE';
          ctx.fillRect(M, ry + rh - 1, contentW, 1);

          var cx = M;
          cols.forEach(function (col) {
            if (col.key === 'grade') {
              var gc = gradeColors[rd.it.gradeKey] || gradeColors['ni'];
              var bw = 62, bh = 36;
              var bx = cx + (col.w - bw) / 2;
              var by = ry + (rh - bh) / 2;
              ctx.fillStyle = gc.bg;
              ctx.fillRect(bx, by, bw, bh);
              ctx.strokeStyle = gc.bd;
              ctx.lineWidth = 1.6;
              ctx.strokeRect(bx, by, bw, bh);
              ctx.fillStyle = gc.fg;
              ctx.font = '600 22px ' + fontStack;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(rd.vals.grade, cx + col.w / 2, ry + rh / 2 + 1);
            } else {
              var lines = rd.wrapped[col.key];
              var isMuted = rd.vals[col.key] === '—';
              ctx.fillStyle = isMuted ? '#8C7E82' : (col.key === 'name' ? '#211417' : '#3A2E31');
              ctx.font = (col.key === 'name') ? ('600 22px ' + fontStack) : ('400 21px ' + fontStack);
              ctx.textAlign = col.align === 'center' ? 'center' : 'left';
              ctx.textBaseline = 'top';
              var lineH = 29;
              var startY = ry + (rh - lines.length * lineH) / 2 + 2;
              var tx2 = col.align === 'center' ? (cx + col.w / 2) : (cx + 11);
              lines.forEach(function (ln, li) {
                ctx.fillText(ln, tx2, startY + li * lineH);
              });
            }
            cx += col.w;
          });

          ctx.fillStyle = '#EAE1DC';
          var vx = M;
          for (var ci = 0; ci < cols.length - 1; ci++) {
            vx += cols[ci].w;
            ctx.fillRect(vx, ry, 1, rh);
          }
          ry += rh;
        });

        ctx.strokeStyle = '#C7BBB6';
        ctx.lineWidth = 2;
        ctx.strokeRect(M, tblTop, contentW, ry - tblTop);

        var fy = H - M - 24;
        ctx.fillStyle = '#DDD3CE';
        ctx.fillRect(M, fy - 16, contentW, 1.5);
        ctx.fillStyle = '#6B585D';
        ctx.font = '400 20px ' + fontStack;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Генерисано из еСтудент портала (Електротехнички факултет)', M, fy);
        ctx.textAlign = 'right';
        ctx.fillText('Страна ' + (pIdx + 1) + ' / ' + pageGroups.length, W - M, fy);

        return { w: W, h: H, jpeg: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)) };
      });

      return assemblePdfFromJpegs(renderedPages);
    }

    var exportPassedBtn = document.getElementById('rez-export-passed-pdf');
    if (exportPassedBtn) {
      exportPassedBtn.addEventListener('click', function () {
        try {
          var passedList = dsPassed.items.slice();
          var ectsSum = passedList.reduce(function (a, it) { return a + (it.ects || 0); }, 0);
          var gSum = passedList.reduce(function (a, it) { return a + (it.gradeNum >= 6 ? it.gradeNum : 0); }, 0);
          var gCnt = passedList.filter(function (it) { return it.gradeNum >= 6; }).length;
          var avgStr = gCnt ? (gSum / gCnt).toFixed(2).replace('.', ',') : '—';
          var meta = 'Положених: ' + passedList.length + '   ·   Укупно ЕСПБ: ' + ectsSum.toFixed(2).replace('.', ',') + '   ·   Просек: ' + avgStr;
          var pdfBytes = buildResultsPdf(passedList, 'Положени испити', meta);
          triggerPdfDownload(pdfBytes, 'polozeni-ispiti.pdf');
          showToast('Извезено у polozeni-ispiti.pdf (' + passedList.length + ' испита).');
        } catch (err) {
          showToast('Грешка при генерисању PDF документа.');
        }
      });
    }

    var exportFilteredBtn = document.getElementById('rez-export-filtered-pdf');
    if (exportFilteredBtn) {
      exportFilteredBtn.addEventListener('click', function () {
        try {
          var visibleItems = [];
          if (state.tab === 'passed' || state.tab === 'all') {
            visibleItems = visibleItems.concat(dsPassed.items.filter(function (it) { return !it.tr.hidden; }));
          }
          if (state.tab === 'failed' || state.tab === 'all') {
            visibleItems = visibleItems.concat(dsFailed.items.filter(function (it) { return !it.tr.hidden; }));
          }
          if (!visibleItems.length) {
            showToast('Нема приказаних испита за извоз.');
            return;
          }
          var meta = 'Приказано испита: ' + visibleItems.length;
          var pdfBytes = buildResultsPdf(visibleItems, 'Резултати испита (филтрирани приказ)', meta);
          triggerPdfDownload(pdfBytes, 'rezultati-ispita.pdf');
          showToast('Извезено у rezultati-ispita.pdf (' + visibleItems.length + ' испита).');
        } catch (err) {
          showToast('Грешка при генерисању PDF документа.');
        }
      });
    }
  }

  // Page: Распоред часова — compact morphing search bar with symmetric liquid transitions
  function initRasporedSearch() {
    var form = document.querySelector('[data-sched-form]');
    var bar = document.querySelector('[data-sched-bar]');
    var modeSelect = document.querySelector('[data-sched-mode]');
    var paramsSlot = document.querySelector('[data-sched-params]');
    var submitSlot = document.querySelector('[data-sched-submit]');
    var feedbackEl = document.querySelector('[data-sched-feedback]');
    if (!form || !bar || !modeSelect || !paramsSlot || !submitSlot) return;

    var LIQUID_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    var CONTAINER_MS = 320;
    var CONTENT_MS = 240;
    var INDEX_RE = /^\d{4}\/\d{4}$/;

    var PROFILES = [
      { value: 'RTI', label: 'РТИ — Рачунарска техника и информатика' },
      { value: 'SI', label: 'СИ — Софтверско инжењерство' },
      { value: 'ER', label: 'ЕР — Електротехника и рачунарство' },
      { value: 'OE', label: 'ОЕ — Општа електротехника' },
      { value: 'EE', label: 'ЕЕ — Енергетика' },
      { value: 'OG', label: 'ОГ — Електроника' },
      { value: 'TI', label: 'ТИ — Телекомуникације' },
      { value: 'FE', label: 'ФЕ — Физичка електроника' }
    ];

    var currentMode = modeSelect.value || 'my';
    var transitionSeq = 0;
    var activeAnims = [];

    function prefersReducedMotion() {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function cancelActiveAnims() {
      activeAnims.forEach(function (anim) {
        try { anim.cancel(); } catch (e) {}
      });
      activeAnims = [];
      bar.style.width = '';
      bar.style.height = '';
      bar.style.overflow = '';
    }

    function clearFeedback() {
      if (!feedbackEl) return;
      feedbackEl.hidden = true;
      feedbackEl.textContent = '';
      feedbackEl.removeAttribute('data-kind');
    }

    function setFeedback(msg, kind) {
      if (!feedbackEl) return;
      feedbackEl.textContent = msg;
      if (kind) feedbackEl.setAttribute('data-kind', kind);
      else feedbackEl.removeAttribute('data-kind');
      feedbackEl.hidden = false;
    }

    function buildModeNodes(mode) {
      if (mode === 'my') return { params: null, submit: null };

      var frag = document.createDocumentFragment();
      var wrap = document.createElement('div');
      wrap.className = (mode === 'profile') ? 'sched-pair' : 'sched-param-field';

      if (mode === 'student') {
        wrap.innerHTML =
          '<label class="sr-only" for="sched-student">Број индекса (формат gggg/bbbb)</label>' +
          '<input autocomplete="off" class="sched-input sched-input--index" id="sched-student" inputmode="numeric" maxlength="9" name="index" placeholder="нпр. 2024/0318" spellcheck="false" type="text">';
        var idxInput = wrap.querySelector('#sched-student');
        idxInput.addEventListener('input', function () {
          var raw = idxInput.value.replace(/[^\d/]/g, '');
          if (/^\d{5,}$/.test(raw)) {
            raw = raw.slice(0, 4) + '/' + raw.slice(4, 8);
          }
          if (idxInput.value !== raw) idxInput.value = raw;
          if (idxInput.getAttribute('aria-invalid') === 'true' && INDEX_RE.test(idxInput.value.trim())) {
            idxInput.removeAttribute('aria-invalid');
            idxInput.removeAttribute('aria-describedby');
            clearFeedback();
          }
        });
        idxInput.addEventListener('blur', function () {
          var v = idxInput.value.trim();
          if (v && !INDEX_RE.test(v)) {
            idxInput.setAttribute('aria-invalid', 'true');
            idxInput.setAttribute('aria-describedby', 'sched-feedback');
            setFeedback('Унесите број индекса у формату gggg/bbbb (нпр. 2024/0318).', 'error');
          }
        });
      } else if (mode === 'course') {
        wrap.innerHTML =
          '<label class="sr-only" for="sched-course">Назив или шифра предмета</label>' +
          '<input autocomplete="off" class="sched-input" id="sched-course" name="course" placeholder="Назив или шифра, нпр. 13Е113БП1" type="search">';
      } else if (mode === 'teacher') {
        wrap.innerHTML =
          '<label class="sr-only" for="sched-teacher">Име и презиме наставника</label>' +
          '<input autocomplete="off" class="sched-input" id="sched-teacher" name="teacher" placeholder="Име и презиме наставника" type="search">';
      } else if (mode === 'profile') {
        var opts = PROFILES.map(function (p) {
          return '<option value="' + p.value + '">' + p.label + '</option>';
        }).join('');
        wrap.innerHTML =
          '<label class="sr-only" for="sched-profile">Профил</label>' +
          '<select class="sched-select sched-select--profile" id="sched-profile" name="profile">' + opts + '</select>' +
          '<label class="sr-only" for="sched-year">Година студија</label>' +
          '<select class="sched-select sched-select--year" id="sched-year" name="year">' +
            '<option value="1">1. година</option>' +
            '<option value="2">2. година</option>' +
            '<option selected value="3">3. година</option>' +
            '<option value="4">4. година</option>' +
          '</select>';
      } else if (mode === 'room') {
        wrap.innerHTML =
          '<label class="sr-only" for="sched-room">Назив или број сале</label>' +
          '<input autocomplete="off" class="sched-input sched-input--room" id="sched-room" name="room" placeholder="Сала, нпр. Амф. 65, 310" type="search">';
      }

      frag.appendChild(wrap);

      var subFrag = document.createDocumentFragment();
      var submitBtn = document.createElement('button');
      submitBtn.type = 'submit';
      submitBtn.className = 'btn svelte-1y20w01 btn-primary sched-submit-btn';
      submitBtn.textContent = 'Прикажи';

      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'sched-reset-btn';
      resetBtn.setAttribute('aria-label', 'Врати на Мој распоред');
      resetBtn.setAttribute('title', 'Врати на Мој распоред');
      resetBtn.textContent = '×';
      resetBtn.addEventListener('click', function () {
        modeSelect.value = 'my';
        switchMode('my', false);
        modeSelect.focus({ preventScroll: true });
      });

      subFrag.appendChild(submitBtn);
      subFrag.appendChild(resetBtn);
      return { params: frag, submit: subFrag };
    }

    function mountModeImmediate(mode, focusInput) {
      form.setAttribute('data-mode', mode);
      paramsSlot.innerHTML = '';
      submitSlot.innerHTML = '';
      var built = buildModeNodes(mode);
      if (built.params) paramsSlot.appendChild(built.params);
      if (built.submit) submitSlot.appendChild(built.submit);
      if (focusInput && mode !== 'my') {
        var firstCtrl = paramsSlot.querySelector('input, select');
        if (firstCtrl) firstCtrl.focus({ preventScroll: true });
      }
    }

    function switchMode(nextMode, focusInput) {
      if (nextMode === currentMode) return;
      var prevMode = currentMode;
      currentMode = nextMode;
      var seq = ++transitionSeq;
      clearFeedback();
      cancelActiveAnims();

      var reduced = prefersReducedMotion() || typeof Element.prototype.animate !== 'function';
      if (reduced) {
        mountModeImmediate(nextMode, focusInput);
        if (typeof Element.prototype.animate === 'function' && nextMode !== 'my') {
          var targets = [paramsSlot, submitSlot];
          targets.forEach(function (el) {
            var a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
            activeAnims.push(a);
          });
        }
        return;
      }

      // Measure FIRST geometry before any DOM mutation
      var firstRect = bar.getBoundingClientRect();

      // Symmetric EXIT: collapsing from parameter mode back to "my"
      if (nextMode === 'my') {
        var outgoing = [paramsSlot, submitSlot].filter(function (el) { return el.childNodes.length > 0; });

        // Measure target collapsed width/height by temporarily hiding slots
        var prevParamDisp = paramsSlot.style.display;
        var prevSubDisp = submitSlot.style.display;
        paramsSlot.style.display = 'none';
        submitSlot.style.display = 'none';
        form.setAttribute('data-mode', 'my');
        var lastRect = bar.getBoundingClientRect();
        paramsSlot.style.display = prevParamDisp;
        submitSlot.style.display = prevSubDisp;

        // Lock current size, then smoothly contract container & dissolve outgoing content symmetrically
        bar.style.overflow = 'hidden';
        var barAnim = bar.animate(
          [
            { width: firstRect.width + 'px', height: firstRect.height + 'px' },
            { width: lastRect.width + 'px', height: lastRect.height + 'px' }
          ],
          { duration: CONTAINER_MS, easing: LIQUID_EASE, fill: 'forwards' }
        );
        activeAnims.push(barAnim);

        outgoing.forEach(function (el) {
          var outAnim = el.animate(
            [
              { opacity: 1, transform: 'scale(1) translateY(0px)', filter: 'blur(0px)' },
              { opacity: 0, transform: 'scale(0.95) translateY(-3px)', filter: 'blur(5px)' }
            ],
            { duration: Math.round(CONTENT_MS * 0.85), easing: LIQUID_EASE, fill: 'forwards' }
          );
          activeAnims.push(outAnim);
        });

        barAnim.onfinish = function () {
          if (seq !== transitionSeq) return;
          paramsSlot.innerHTML = '';
          submitSlot.innerHTML = '';
          cancelActiveAnims();
        };
        return;
      }

      // ENTER ("my" -> param mode) OR MORPH (paramA -> paramB)
      mountModeImmediate(nextMode, false);
      var lastRect = bar.getBoundingClientRect();

      bar.style.overflow = 'hidden';
      var morphAnim = bar.animate(
        [
          { width: firstRect.width + 'px', height: firstRect.height + 'px' },
          { width: lastRect.width + 'px', height: lastRect.height + 'px' }
        ],
        { duration: CONTAINER_MS, easing: LIQUID_EASE }
      );
      activeAnims.push(morphAnim);

      var incoming = prevMode === 'my' ? [paramsSlot, submitSlot] : [paramsSlot];
      incoming.forEach(function (el) {
        var inAnim = el.animate(
          [
            { opacity: 0, transform: 'scale(0.95) translateY(3px)', filter: 'blur(5px)' },
            { opacity: 1, transform: 'scale(1) translateY(0px)', filter: 'blur(0px)' }
          ],
          { duration: CONTENT_MS, easing: LIQUID_EASE }
        );
        activeAnims.push(inAnim);
      });

      morphAnim.onfinish = function () {
        if (seq !== transitionSeq) return;
        bar.style.overflow = '';
        if (focusInput) {
          var firstCtrl = paramsSlot.querySelector('input, select');
          if (firstCtrl) firstCtrl.focus({ preventScroll: true });
        }
      };
    }

    modeSelect.addEventListener('change', function () {
      switchMode(modeSelect.value, true);
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (currentMode === 'my') return;

      if (currentMode === 'student') {
        var idxInput = paramsSlot.querySelector('#sched-student');
        var val = idxInput ? idxInput.value.trim() : '';
        if (!INDEX_RE.test(val)) {
          if (idxInput) {
            idxInput.setAttribute('aria-invalid', 'true');
            idxInput.setAttribute('aria-describedby', 'sched-feedback');
            idxInput.focus();
          }
          setFeedback('Унесите број индекса у формату gggg/bbbb (нпр. 2024/0318).', 'error');
          return;
        }
        idxInput.removeAttribute('aria-invalid');
        idxInput.removeAttribute('aria-describedby');
        setFeedback('Приказан је демо распоред за студента ' + val + ' (локални прототип).', 'info');
        return;
      }

      if (currentMode === 'profile') {
        var profSel = paramsSlot.querySelector('#sched-profile');
        var yearSel = paramsSlot.querySelector('#sched-year');
        var pLabel = profSel ? profSel.value : '';
        var yLabel = yearSel ? yearSel.options[yearSel.selectedIndex].textContent : '';
        setFeedback('Приказан је демо распоред за профил ' + pLabel + ' (' + yLabel + ').', 'info');
        return;
      }

      var textInput = paramsSlot.querySelector('input');
      var query = textInput ? textInput.value.trim() : '';
      if (!query) {
        if (textInput) {
          textInput.setAttribute('aria-invalid', 'true');
          textInput.setAttribute('aria-describedby', 'sched-feedback');
          textInput.focus();
        }
        setFeedback('Унесите параметар за претрагу пре приказа распореда.', 'error');
        return;
      }
      textInput.removeAttribute('aria-invalid');
      textInput.removeAttribute('aria-describedby');
      var modeLabel = modeSelect.options[modeSelect.selectedIndex].textContent;
      setFeedback('Претрага „' + modeLabel + ': ' + query + '“ (локални прототип).', 'info');
    });
  }

  // --- Shared standalone PDF 1.4 binary builder (A4 Landscape, zero external deps) ---
  function encodeAscii(str) {
    var arr = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xff;
    return arr;
  }

  function dataUrlToBytes(dataUrl) {
    var b64 = dataUrl.split(',')[1] || '';
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i) & 0xff;
    return arr;
  }

  function assemblePdfFromJpegs(pages) {
    var pageW = 841.89;
    var pageH = 595.28;
    var parts = [];
    var byteLen = 0;
    function pushBytes(u8) { parts.push(u8); byteLen += u8.length; }
    function pushStr(s) { pushBytes(encodeAscii(s)); }

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    var offsets = [0];
    var pageIds = [];
    var nextObj = 3;
    var pageDefs = pages.map(function (pg) {
      var pid = nextObj++;
      var iid = nextObj++;
      var cid = nextObj++;
      pageIds.push(pid);
      return { pid: pid, iid: iid, cid: cid, w: pg.w, h: pg.h, jpeg: pg.jpeg };
    });

    offsets.push(byteLen);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(byteLen);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [' + pageIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + pageIds.length + ' >>\nendobj\n');

    pageDefs.forEach(function (d) {
      offsets.push(byteLen);
      pushStr(
        d.pid + ' 0 obj\n'
        + '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageW.toFixed(2) + ' ' + pageH.toFixed(2) + '] '
        + '/Resources << /XObject << /Im0 ' + d.iid + ' 0 R >> >> '
        + '/Contents ' + d.cid + ' 0 R >>\nendobj\n'
      );

      offsets.push(byteLen);
      pushStr(
        d.iid + ' 0 obj\n'
        + '<< /Type /XObject /Subtype /Image /Width ' + d.w + ' /Height ' + d.h
        + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + d.jpeg.length + ' >>\nstream\n'
      );
      pushBytes(d.jpeg);
      pushStr('\nendstream\nendobj\n');

      var streamStr = 'q\n' + pageW.toFixed(2) + ' 0 0 ' + pageH.toFixed(2) + ' 0 0 cm\n/Im0 Do\nQ\n';
      offsets.push(byteLen);
      pushStr(d.cid + ' 0 obj\n<< /Length ' + streamStr.length + ' >>\nstream\n' + streamStr + 'endstream\nendobj\n');
    });

    var xrefPos = byteLen;
    pushStr('xref\n0 ' + offsets.length + '\n');
    pushStr('0000000000 65535 f \n');
    for (var k = 1; k < offsets.length; k++) {
      pushStr(String(offsets[k]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n');

    var out = new Uint8Array(byteLen);
    var pos = 0;
    for (var p = 0; p < parts.length; p++) {
      out.set(parts[p], pos);
      pos += parts[p].length;
    }
    return out;
  }

  function triggerPdfDownload(pdfBytes, filename) {
    var blob = new Blob([pdfBytes], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  // --- Ispiti: Calendar + Table switcher for Registered Exams ---
  function initIspitiCalendar() {
    var calWrap = document.getElementById('isp-reg-calendar');
    var tableWrap = document.getElementById('isp-reg-table');
    if (!calWrap || !tableWrap) return;

    var VIEW_KEY = 'estudent.ispiti.regView.v1';
    var MONTHS_SR = [
      'Јануар', 'Фебруар', 'Март', 'Април', 'Мај', 'Јун',
      'Јул', 'Август', 'Септембар', 'Октобар', 'Новембар', 'Децембар'
    ];
    var MONTHS_GEN = [
      'јануару', 'фебруару', 'марту', 'априлу', 'мају', 'јуну',
      'јулу', 'августу', 'септембру', 'октобру', 'новембру', 'децембру'
    ];
    var MONTHS_SHORT = [
      'Јан', 'Феб', 'Мар', 'Апр', 'Мај', 'Јун',
      'Јул', 'Авг', 'Сеп', 'Окт', 'Нов', 'Дец'
    ];
    var WEEKDAYS = ['Пон', 'Уто', 'Сре', 'Чет', 'Пет', 'Суб', 'Нед'];

    var rows = Array.prototype.slice.call(tableWrap.querySelectorAll('tbody tr.table-row-main'));
    var exams = rows.map(function (tr) {
      var iso = (tr.getAttribute('data-date') || '').trim();
      var parts = iso.split('-');
      var y = parseInt(parts[0], 10) || 2026;
      var m = (parseInt(parts[1], 10) || 1) - 1;
      var d = parseInt(parts[2], 10) || 1;
      return {
        subject: tr.getAttribute('data-subject') || '',
        dateIso: iso,
        year: y,
        month: m,
        day: d,
        dateLabel: tr.getAttribute('data-date-label') || '',
        time: tr.getAttribute('data-time') || '',
        room: tr.getAttribute('data-room') || '',
        term: tr.getAttribute('data-term') || '',
        teacher: tr.getAttribute('data-teacher') || '',
        confirmed: tr.getAttribute('data-confirmed') === 'true',
        grade: (tr.getAttribute('data-grade') || '').trim(),
        message: (tr.getAttribute('data-message') || '').trim()
      };
    });

    var byDate = {};
    var monthMap = {};
    var examMonths = [];
    exams.forEach(function (ex) {
      if (!byDate[ex.dateIso]) byDate[ex.dateIso] = [];
      byDate[ex.dateIso].push(ex);
      var mk = ex.year + '-' + String(ex.month + 1).padStart(2, '0');
      if (!monthMap[mk]) {
        monthMap[mk] = { key: mk, year: ex.year, month: ex.month, count: 0, hasGrade: false };
        examMonths.push(monthMap[mk]);
      }
      monthMap[mk].count++;
      if (ex.grade) monthMap[mk].hasGrade = true;
    });
    examMonths.sort(function (a, b) { return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0); });

    var firstM = examMonths[0] || { year: 2026, month: 10 };
    var state = {
      view: 'calendar',
      year: firstM.year,
      month: firstM.month,
      selectedDate: null
    };

    var reqView = params ? params.get('regview') : null;
    if (reqView === 'table' || reqView === 'calendar') {
      state.view = reqView;
    } else {
      var savedView = readStore(VIEW_KEY, 'calendar');
      if (savedView === 'table' || savedView === 'calendar') state.view = savedView;
    }

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function gradeBadgeClass(g) {
      if (g === '10' || g === '9' || g === '8' || g === '7' || g === '6') return 'grade-badge--' + g;
      if (g === '5') return 'grade-badge--fail';
      return 'grade-badge--ni';
    }

    function shortTitle(subj) {
      var words = subj.split(/\s+/);
      if (words.length <= 2) return subj;
      return words.slice(0, 2).join(' ') + '…';
    }

    function applyView(v, persist) {
      state.view = (v === 'table') ? 'table' : 'calendar';
      calWrap.hidden = state.view !== 'calendar';
      tableWrap.hidden = state.view !== 'table';
      document.querySelectorAll('.isp-view-btn[data-reg-view]').forEach(function (btn) {
        var active = btn.getAttribute('data-reg-view') === state.view;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (persist) writeStore(VIEW_KEY, state.view);
    }

    document.querySelectorAll('.isp-view-btn[data-reg-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyView(btn.getAttribute('data-reg-view'), true);
      });
    });

    function buildAgendaCard(ex) {
      var hasGrade = !!ex.grade;
      var dtStr = ex.time ? (ex.dateLabel + ' · ' + ex.time) : ex.dateLabel;
      var gradeHtml = hasGrade
        ? '<span class="grade-badge ' + gradeBadgeClass(ex.grade) + '" title="Унета оцена: ' + esc(ex.grade) + '">' + esc(ex.grade) + '</span>'
        : '';
      var statusHtml = ex.confirmed
        ? '<span class="status-pill status-pill--confirmed">✓ Потврђено</span>'
        : '<span class="status-pill status-pill--unconfirmed">Није потврђено</span>';
      var badgeGroup = '<span class="card-badge-group">' + gradeHtml + statusHtml + '</span>';
      var roomHtml = ex.room ? '<span>' + esc(ex.room) + '</span>' : '<span class="cell-muted">Сала није објављена</span>';
      var msgHtml = ex.message
        ? '<div class="card-field svelte-o0jihj card-field--secondary card-field--wide"><span class="card-label svelte-o0jihj">Порука</span> <span class="card-value svelte-o0jihj">' + esc(ex.message) + '</span></div>'
        : '';
      var actionsHtml = ex.confirmed
        ? '<button aria-label="Одјави испит — ' + esc(ex.subject) + '" class="action-btn danger svelte-o0jihj" data-action="odjavi" data-subject="' + esc(ex.subject) + '" title="Одјави испит" type="button">Одјави</button>'
        : '<button aria-label="Потврди излазак — ' + esc(ex.subject) + '" class="action-btn success svelte-o0jihj" data-action="potvrdi" data-subject="' + esc(ex.subject) + '" title="Потврди излазак" type="button">Потврди</button>'
          + '<button aria-label="Одјави испит — ' + esc(ex.subject) + '" class="action-btn danger svelte-o0jihj" data-action="odjavi" data-subject="' + esc(ex.subject) + '" title="Одјави испит" type="button">Одјави</button>';

      return (
        '<article class="isp-cal-card"' + (hasGrade ? ' data-has-grade="true"' : '') + '>'
        + '<div class="isp-cal-card-top">'
        +   '<div class="isp-cal-card-subj">' + esc(ex.subject) + '</div>'
        +   badgeGroup
        + '</div>'
        + '<div class="isp-cal-card-meta">'
        +   '<span class="isp-cal-card-date">' + esc(dtStr) + '</span>'
        +   roomHtml
        + '</div>'
        + '<details class="card-details">'
        +   '<summary>Детаљи</summary>'
        +   '<div class="card-details-grid">'
        +     '<div class="card-field svelte-o0jihj card-field--secondary card-field--wide"><span class="card-label svelte-o0jihj">Рок</span> <span class="card-value svelte-o0jihj">' + esc(ex.term) + '</span></div>'
        +     '<div class="card-field svelte-o0jihj card-field--secondary card-field--wide"><span class="card-label svelte-o0jihj">Наставници</span> <span class="card-value svelte-o0jihj">' + esc(ex.teacher) + '</span></div>'
        +     msgHtml
        +   '</div>'
        + '</details>'
        + '<div class="card-actions svelte-o0jihj">' + actionsHtml + '</div>'
        + '</article>'
      );
    }

    function renderCalendar() {
      var curMk = state.year + '-' + String(state.month + 1).padStart(2, '0');

      // Quick jump pills for months with exams
      var jumpsHtml = '<div class="isp-cal-jumps" role="navigation" aria-label="Месеци са пријављеним испитима">';
      examMonths.forEach(function (em) {
        var isAct = em.key === curMk;
        jumpsHtml +=
          '<button type="button" class="isp-cal-jump' + (isAct ? ' active' : '') + '" data-jump-y="' + em.year + '" data-jump-m="' + em.month + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">'
          + '<span>' + MONTHS_SHORT[em.month] + ' ' + em.year + '.</span>'
          + '<span class="isp-cal-jump-cnt">(' + em.count + ')</span>'
          + '</button>';
      });
      jumpsHtml += '</div>';

      // Build Monday-first month grid
      var firstDay = new Date(state.year, state.month, 1);
      var lead = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
      var daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
      var prevMonthDays = new Date(state.year, state.month, 0).getDate();
      var totalCells = Math.ceil((lead + daysInMonth) / 7) * 7;

      var wdHtml = '<div class="isp-cal-weekdays">' + WEEKDAYS.map(function (w) {
        return '<div class="isp-cal-wd">' + w + '</div>';
      }).join('') + '</div>';

      var cellsHtml = '<div class="isp-cal-grid">';
      for (var i = 0; i < totalCells; i++) {
        var dayNum, outside = false, iso = '';
        if (i < lead) {
          dayNum = prevMonthDays - lead + i + 1;
          outside = true;
        } else if (i >= lead + daysInMonth) {
          dayNum = i - (lead + daysInMonth) + 1;
          outside = true;
        } else {
          dayNum = i - lead + 1;
          iso = state.year + '-' + String(state.month + 1).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0');
        }

        var dayExams = (!outside && byDate[iso]) ? byDate[iso] : [];
        if (dayExams.length > 0) {
          var isSelected = state.selectedDate === iso;
          var anyGrade = dayExams.some(function (e) { return !!e.grade; });
          var cls = 'isp-cal-day isp-cal-day--has-exam'
            + (anyGrade ? ' isp-cal-day--has-grade' : '')
            + (isSelected ? ' isp-cal-day--selected' : '');
          var ariaSummary = dayNum + '. ' + MONTHS_SR[state.month].toLowerCase() + ' ' + state.year + '. — '
            + dayExams.map(function (e) { return e.subject + (e.grade ? (' (оцена ' + e.grade + ')') : ''); }).join(', ');

          var chips = dayExams.slice(0, 2).map(function (e) {
            var lbl = (e.time ? (e.time + ' ') : '') + shortTitle(e.subject);
            return '<span class="isp-cal-chip" title="' + esc(e.subject) + '">' + esc(lbl) + '</span>';
          }).join('');

          var dots = '<span class="isp-cal-dots" aria-hidden="true">' + dayExams.map(function (e) {
            var dCls = e.grade || e.confirmed ? 'isp-cal-dot--confirmed' : 'isp-cal-dot--pending';
            return '<span class="isp-cal-dot ' + dCls + '"></span>';
          }).join('') + '</span>';

          cellsHtml +=
            '<button type="button" class="' + cls + '" data-cal-date="' + iso + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '" aria-label="' + esc(ariaSummary) + '">'
            + '<span class="isp-cal-day-num">' + dayNum + '</span>'
            + chips
            + dots
            + '</button>';
        } else {
          cellsHtml +=
            '<div class="isp-cal-day' + (outside ? ' isp-cal-day--outside' : '') + '">'
            + '<span class="isp-cal-day-num">' + dayNum + '</span>'
            + '</div>';
        }
      }
      cellsHtml += '</div>';

      var legendHtml =
        '<div class="isp-cal-legend">'
        + '<span class="isp-cal-legend-item"><span class="isp-cal-dot isp-cal-dot--confirmed"></span>Потврђен испит</span>'
        + '<span class="isp-cal-legend-item"><span class="isp-cal-dot isp-cal-dot--pending"></span>Чека потврду</span>'
        + '</div>';

      var calBoxHtml =
        '<div class="isp-cal-box">'
        + '<div class="isp-cal-nav">'
        +   '<button type="button" class="isp-cal-nav-btn" data-cal-step="-1" aria-label="Претходни месец"><svg aria-hidden="true" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="16"><path d="M15 18l-6-6 6-6"></path></svg></button>'
        +   '<h3 class="isp-cal-month-title">' + MONTHS_SR[state.month] + ' ' + state.year + '.</h3>'
        +   '<button type="button" class="isp-cal-nav-btn" data-cal-step="1" aria-label="Следећи месец"><svg aria-hidden="true" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="16"><path d="M9 18l6-6-6-6"></path></svg></button>'
        + '</div>'
        + wdHtml
        + cellsHtml
        + legendHtml
        + '</div>';

      // Agenda panel (selected day OR all exams in active month)
      var monthExams = exams.filter(function (e) { return e.year === state.year && e.month === state.month; });
      var shownExams = state.selectedDate ? (byDate[state.selectedDate] || []) : monthExams;
      var panelTitle, resetBtn = '';
      if (state.selectedDate && shownExams.length) {
        panelTitle = shownExams[0].dateLabel + ' (' + shownExams.length + ')';
        resetBtn = '<button type="button" class="isp-cal-reset" data-cal-clear="1">Сви у месецу</button>';
      } else {
        panelTitle = MONTHS_SR[state.month] + ' ' + state.year + '. (' + monthExams.length + ')';
      }

      var panelBody;
      if (shownExams.length > 0) {
        panelBody = shownExams.map(buildAgendaCard).join('');
      } else {
        var nextEm = examMonths.filter(function (em) { return em.key > curMk; })[0] || examMonths[0];
        var nextBtn = nextEm
          ? '<button type="button" class="isp-cal-reset" data-jump-y="' + nextEm.year + '" data-jump-m="' + nextEm.month + '">Скочи на ' + MONTHS_SR[nextEm.month] + ' ' + nextEm.year + '. →</button>'
          : '';
        panelBody =
          '<div class="isp-cal-empty">'
          + '<span>Нема пријављених испита у ' + MONTHS_GEN[state.month] + ' ' + state.year + '.</span>'
          + nextBtn
          + '</div>';
      }

      var panelHtml =
        '<div class="isp-cal-panel" aria-live="polite">'
        + '<div class="isp-cal-panel-head">'
        +   '<h3 class="isp-cal-panel-title">' + esc(panelTitle) + '</h3>'
        +   resetBtn
        + '</div>'
        + panelBody
        + '</div>';

      calWrap.innerHTML = jumpsHtml + '<div class="isp-cal-layout">' + calBoxHtml + panelHtml + '</div>';
    }

    calWrap.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || typeof t.closest !== 'function') return;

      var stepBtn = t.closest('[data-cal-step]');
      if (stepBtn) {
        var delta = parseInt(stepBtn.getAttribute('data-cal-step'), 10) || 0;
        var nextD = new Date(state.year, state.month + delta, 1);
        state.year = nextD.getFullYear();
        state.month = nextD.getMonth();
        state.selectedDate = null;
        renderCalendar();
        return;
      }

      var jumpBtn = t.closest('[data-jump-y]');
      if (jumpBtn) {
        state.year = parseInt(jumpBtn.getAttribute('data-jump-y'), 10);
        state.month = parseInt(jumpBtn.getAttribute('data-jump-m'), 10);
        state.selectedDate = null;
        renderCalendar();
        return;
      }

      var clearBtn = t.closest('[data-cal-clear]');
      if (clearBtn) {
        state.selectedDate = null;
        renderCalendar();
        return;
      }

      var dayBtn = t.closest('[data-cal-date]');
      if (dayBtn) {
        var picked = dayBtn.getAttribute('data-cal-date');
        state.selectedDate = (state.selectedDate === picked) ? null : picked;
        renderCalendar();
        return;
      }
    });

    renderCalendar();
    applyView(state.view, false);

    // Button 1: Add to calendar (WIP placeholder + tooltip/toast)
    var addCalBtn = document.getElementById('isp-add-calendar-btn');
    if (addCalBtn) {
      addCalBtn.addEventListener('click', function () {
        showToast('Додавање у календар — функционалност у изради.');
      });
    }

    // Button 2: Export registered exams table as a standalone multi-page A4 PDF
    var exportPdfBtn = document.getElementById('isp-export-pdf-btn');
    if (exportPdfBtn) {
      exportPdfBtn.addEventListener('click', function () {
        try {
          var pdfBytes = buildRegisteredExamsPdf(exams);
          triggerPdfDownload(pdfBytes, 'prijavljeni-ispiti.pdf');
          showToast('Извезено у prijavljeni-ispiti.pdf.');
        } catch (err) {
          showToast('Грешка при генерисању PDF документа.');
        }
      });
    }

    function wrapCanvasText(ctx, text, maxW) {
      var str = String(text || '').trim();
      if (!str) return ['—'];
      var words = str.split(/\s+/);
      var lines = [];
      var cur = '';
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        var cand = cur ? (cur + ' ' + w) : w;
        if (ctx.measureText(cand).width <= maxW) {
          cur = cand;
        } else {
          if (cur) lines.push(cur);
          // Break single oversized token if needed
          if (ctx.measureText(w).width > maxW) {
            var part = '';
            for (var c = 0; c < w.length; c++) {
              if (ctx.measureText(part + w[c]).width > maxW && part) {
                lines.push(part);
                part = w[c];
              } else {
                part += w[c];
              }
            }
            cur = part;
          } else {
            cur = w;
          }
        }
      }
      if (cur) lines.push(cur);
      return lines.length ? lines : ['—'];
    }

    function buildRegisteredExamsPdf(examList) {
      // Render crisp high-DPI A4 Landscape pages using Canvas 2D + loaded Cyrillic font
      var W = 2200;
      var H = 1556;
      var M = 84;
      var contentW = W - M * 2;
      var fontStack = '"IBM Plex Sans", "Segoe UI", system-ui, Arial, sans-serif';

      var userEl = document.querySelector('.menu-mobile .username, .user-menu-trigger');
      var studentId = userEl ? userEl.textContent.replace(/[▾\s]+/g, ' ').trim() : 'np240318d';
      var stanjeEl = document.querySelector('.stanje strong');
      var stanjeTxt = stanjeEl ? stanjeEl.textContent.trim() : '';

      var now = new Date();
      var pad2 = function (n) { return String(n).padStart(2, '0'); };
      var exportedAt = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear() + '. ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());

      var cols = [
        { key: 'num', label: '#', w: 58, align: 'center' },
        { key: 'subject', label: 'Предмет', w: 350, align: 'left' },
        { key: 'term', label: 'Рок', w: 315, align: 'left' },
        { key: 'datetime', label: 'Датум и термин', w: 205, align: 'left' },
        { key: 'room', label: 'Сала', w: 245, align: 'left' },
        { key: 'teacher', label: 'Наставници', w: 265, align: 'left' },
        { key: 'status', label: 'Статус', w: 175, align: 'center' },
        { key: 'grade', label: 'Оцена', w: 105, align: 'center' },
        { key: 'message', label: 'Порука', w: 314, align: 'left' }
      ];
      // Normalize last column width to fit exact contentW
      var sumW = cols.reduce(function (acc, c) { return acc + c.w; }, 0);
      cols[cols.length - 1].w += (contentW - sumW);

      var measureCanvas = document.createElement('canvas');
      measureCanvas.width = W;
      measureCanvas.height = H;
      var mctx = measureCanvas.getContext('2d');
      mctx.font = '400 23px ' + fontStack;

      var rowData = examList.map(function (ex, idx) {
        var dt = ex.time ? (ex.dateLabel + ' · ' + ex.time) : (ex.dateLabel || '—');
        var vals = {
          num: String(idx + 1),
          subject: ex.subject || '—',
          term: ex.term || '—',
          datetime: dt,
          room: ex.room || '—',
          teacher: ex.teacher || '—',
          status: ex.confirmed ? 'Потврђено' : 'Није потврђено',
          grade: ex.grade || '—',
          message: ex.message || '—'
        };
        var wrapped = {};
        var maxLines = 1;
        cols.forEach(function (col) {
          mctx.font = (col.key === 'subject' || col.key === 'grade' || col.key === 'status')
            ? ('600 23px ' + fontStack)
            : ('400 22px ' + fontStack);
          var padX = (col.key === 'status' || col.key === 'grade') ? 16 : 22;
          wrapped[col.key] = wrapCanvasText(mctx, vals[col.key], col.w - padX);
          if (wrapped[col.key].length > maxLines) maxLines = wrapped[col.key].length;
        });
        return {
          ex: ex,
          vals: vals,
          wrapped: wrapped,
          height: Math.max(66, maxLines * 31 + 28)
        };
      });

      var headerBandH = 196;
      var tableHeadH = 58;
      var footerH = 66;
      var maxTableY = H - M - footerH;

      // Split rows across pages if needed
      var pageGroups = [];
      var curGroup = [];
      var curY = M + headerBandH + tableHeadH;
      rowData.forEach(function (rd) {
        if (curGroup.length > 0 && curY + rd.height > maxTableY) {
          pageGroups.push(curGroup);
          curGroup = [];
          curY = M + headerBandH + tableHeadH;
        }
        curGroup.push(rd);
        curY += rd.height;
      });
      if (curGroup.length > 0 || pageGroups.length === 0) pageGroups.push(curGroup);

      var renderedPages = pageGroups.map(function (group, pageIdx) {
        var canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext('2d');

        // Clean paper background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, W, H);

        // Top ETF Burgundy accent bar + gold trim
        ctx.fillStyle = '#8D1B26';
        ctx.fillRect(0, 0, W, 22);
        ctx.fillStyle = '#B3A368';
        ctx.fillRect(0, 22, W, 5);

        // Document header
        var y = M;
        ctx.fillStyle = '#6B585D';
        ctx.font = '600 21px ' + fontStack;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('ЕЛЕКТРОТЕХНИЧКИ ФАКУЛТЕТ УНИВЕРЗИТЕТА У БЕОГРАДУ · еСТУДЕНТ', M, y);

        y += 34;
        ctx.fillStyle = '#211417';
        ctx.font = '600 44px ' + fontStack;
        ctx.fillText('Пријављени испити', M, y);

        // Metadata line
        y += 62;
        var metaBits = ['Студент: ' + studentId, 'Укупно пријављених: ' + examList.length];
        if (stanjeTxt) metaBits.push(stanjeTxt);
        metaBits.push('Датум извоза: ' + exportedAt);
        ctx.fillStyle = '#544146';
        ctx.font = '400 22px ' + fontStack;
        ctx.fillText(metaBits.join('   ·   '), M, y);

        // Divider rule
        var tblTop = M + headerBandH;
        ctx.fillStyle = '#E4D8D4';
        ctx.fillRect(M, tblTop - 18, contentW, 2);

        // Table header row
        ctx.fillStyle = '#240C11';
        ctx.fillRect(M, tblTop, contentW, tableHeadH);
        ctx.fillStyle = '#FAF3F0';
        ctx.font = '600 21px ' + fontStack;
        ctx.textBaseline = 'middle';

        var x = M;
        cols.forEach(function (col) {
          ctx.textAlign = col.align === 'center' ? 'center' : 'left';
          var tx = col.align === 'center' ? (x + col.w / 2) : (x + 12);
          ctx.fillText(col.label.toUpperCase(), tx, tblTop + tableHeadH / 2 + 1);
          x += col.w;
        });

        // Table rows
        var ry = tblTop + tableHeadH;
        group.forEach(function (rd, rIdx) {
          var rh = rd.height;
          ctx.fillStyle = (rIdx % 2 === 1) ? '#FAF7F5' : '#FFFFFF';
          ctx.fillRect(M, ry, contentW, rh);

          // Row bottom border
          ctx.fillStyle = '#DDD3CE';
          ctx.fillRect(M, ry + rh - 1, contentW, 1);

          var cx = M;
          cols.forEach(function (col) {
            var lines = rd.wrapped[col.key];
            if (col.key === 'status') {
              var ok = rd.ex.confirmed;
              var pillW = col.w - 18;
              var pillH = 36;
              var px = cx + 9;
              var py = ry + (rh - pillH) / 2;
              ctx.fillStyle = ok ? '#E3F2EA' : '#FFF0CF';
              ctx.fillRect(px, py, pillW, pillH);
              ctx.strokeStyle = ok ? '#A5D0BA' : '#E2C785';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(px, py, pillW, pillH);
              ctx.fillStyle = ok ? '#124A2F' : '#5E3F08';
              ctx.font = '600 19px ' + fontStack;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(ok ? '✓ Потврђено' : 'Није потврђено', cx + col.w / 2, ry + rh / 2 + 1);
            } else if (col.key === 'grade' && rd.ex.grade) {
              var bw = 54;
              var bh = 38;
              var bx = cx + (col.w - bw) / 2;
              var by = ry + (rh - bh) / 2;
              ctx.fillStyle = '#E3F2EA';
              ctx.fillRect(bx, by, bw, bh);
              ctx.strokeStyle = '#1B6B46';
              ctx.lineWidth = 2;
              ctx.strokeRect(bx, by, bw, bh);
              ctx.fillStyle = '#124A2F';
              ctx.font = '600 24px ' + fontStack;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(rd.ex.grade, cx + col.w / 2, ry + rh / 2 + 1);
            } else {
              var isMuted = rd.vals[col.key] === '—';
              ctx.fillStyle = isMuted ? '#8C7E82' : (col.key === 'subject' ? '#211417' : '#3A2E31');
              ctx.font = (col.key === 'subject') ? ('600 23px ' + fontStack) : ('400 22px ' + fontStack);
              ctx.textAlign = col.align === 'center' ? 'center' : 'left';
              ctx.textBaseline = 'top';
              var lineH = 31;
              var totalTextH = lines.length * lineH;
              var startY = ry + (rh - totalTextH) / 2 + 2;
              var tx2 = col.align === 'center' ? (cx + col.w / 2) : (cx + 12);
              lines.forEach(function (ln, li) {
                ctx.fillText(ln, tx2, startY + li * lineH);
              });
            }
            cx += col.w;
          });

          // Subtle vertical column dividers
          ctx.fillStyle = '#EAE1DC';
          var vx = M;
          for (var ci = 0; ci < cols.length - 1; ci++) {
            vx += cols[ci].w;
            ctx.fillRect(vx, ry, 1, rh);
          }

          ry += rh;
        });

        // Outer table frame border
        ctx.strokeStyle = '#C7BBB6';
        ctx.lineWidth = 2;
        ctx.strokeRect(M, tblTop, contentW, ry - tblTop);

        // Footer
        var fy = H - M - 24;
        ctx.fillStyle = '#DDD3CE';
        ctx.fillRect(M, fy - 16, contentW, 1.5);
        ctx.fillStyle = '#6B585D';
        ctx.font = '400 20px ' + fontStack;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Генерисано из еСтудент портала (Електротехнички факултет)', M, fy);
        ctx.textAlign = 'right';
        ctx.fillText('Страна ' + (pageIdx + 1) + ' / ' + pageGroups.length, W - M, fy);

        var jpegBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92));
        return { w: W, h: H, jpeg: jpegBytes };
      });

      return assemblePdfFromJpegs(renderedPages);
    }
  }

  // --- Raspored casova: Mobile full-week grid, Calendar WIP button & PDF export ---
  function initRasporedWeekAndTools() {
    var weekEl = document.getElementById('sched-week-mobile');
    var pageEl = document.querySelector('#main-content .page');
    var dayCols = Array.prototype.slice.call(document.querySelectorAll('.days .day-col'));
    if (!dayCols.length) return;

    var MVIEW_KEY = 'estudent.sched.mobileView.v1';
    var SHORT_DAYS = ['Пон', 'Уто', 'Сре', 'Чет', 'Пет'];

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function parseMin(hhmm) {
      var m = /(\d{1,2}):(\d{2})/.exec(hhmm || '');
      if (!m) return 0;
      return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    }

    function shortCode(code) {
      var s = String(code || '').trim();
      var m = /^\d{2}[ЕE]\d{3}(.+)$/i.exec(s);
      if (m && m[1]) return m[1];
      return s.length > 6 ? s.slice(0, 6) : s;
    }

    // Extract single source of truth from existing .day-col DOM
    var days = dayCols.map(function (col, dIdx) {
      var headEl = col.querySelector('.day-head');
      var fullDay = headEl ? headEl.textContent.trim() : SHORT_DAYS[dIdx] || '';
      var terms = Array.prototype.slice.call(col.querySelectorAll('.term')).map(function (btn, tIdx) {
        var timeSpan = btn.querySelector('.term-time > span:first-child');
        var timeStr = timeSpan ? timeSpan.textContent.trim() : '';
        var parts = timeStr.split(/[–-]/);
        var startMin = parseMin(parts[0]);
        var endMin = parseMin(parts[1] || parts[0]);
        if (endMin <= startMin) endMin = startMin + 90;
        var roomEl = btn.querySelector('.term-sala');
        var subjEl = btn.querySelector('.term-predmet');
        var tipEl = btn.querySelector('.term-tip');
        var tipCode = tipEl ? tipEl.textContent.trim() : '';
        var tipTitle = tipEl ? (tipEl.getAttribute('title') || '') : '';
        var isLab = /^В/i.test(tipCode) || /вежб|лаб/i.test(tipTitle);
        return {
          id: dIdx + '-' + tIdx,
          dayIdx: dIdx,
          dayFull: fullDay,
          dayShort: SHORT_DAYS[dIdx] || fullDay.slice(0, 3),
          timeStr: timeStr,
          startLabel: (parts[0] || '').trim(),
          startMin: startMin,
          endMin: endMin,
          room: roomEl ? roomEl.textContent.trim() : '',
          subject: subjEl ? subjEl.textContent.trim() : '',
          shortSubj: shortCode(subjEl ? subjEl.textContent.trim() : ''),
          tip: tipCode,
          tipTitle: tipTitle || (isLab ? 'вежбе' : 'предавања'),
          isLab: isLab
        };
      });
      return { idx: dIdx, full: fullDay, short: SHORT_DAYS[dIdx] || fullDay.slice(0, 3), terms: terms };
    });

    var allTerms = [];
    days.forEach(function (d) { allTerms = allTerms.concat(d.terms); });
    var minHour = 8;
    var maxHour = 17;
    allTerms.forEach(function (t) {
      var sh = Math.floor(t.startMin / 60);
      var eh = Math.ceil(t.endMin / 60);
      if (sh > 0 && sh < minHour) minHour = sh;
      if (eh > maxHour) maxHour = eh;
    });

    // Mobile full-week grid renderer + interactive tap detail bar
    var selectedTermId = null;
    var HOUR_PX = 44;

    function renderMobileWeek() {
      if (!weekEl) return;
      var totalH = (maxHour - minHour) * HOUR_PX;

      var headHtml = '<div class="sched-wk-head"><div></div>' + days.map(function (d) {
        return '<div class="sched-wk-day-hdr">' + esc(d.short) + '</div>';
      }).join('') + '</div>';

      var axisHtml = '<div class="sched-wk-axis" style="height:' + totalH + 'px">';
      for (var hr = minHour; hr <= maxHour; hr++) {
        var topPx = (hr - minHour) * HOUR_PX;
        var extraStyle = (hr === minHour) ? 'transform:translateY(2px)' : (hr === maxHour ? 'transform:translateY(-100%)' : '');
        axisHtml += '<span class="sched-wk-hour-lbl" style="top:' + topPx + 'px;' + extraStyle + '">' + String(hr).padStart(2, '0') + '</span>';
      }
      axisHtml += '</div>';

      var colsHtml = days.map(function (d) {
        var blocks = d.terms.map(function (t) {
          var top = Math.round(((t.startMin - minHour * 60) / 60) * HOUR_PX);
          var height = Math.max(36, Math.round(((t.endMin - t.startMin) / 60) * HOUR_PX) - 2);
          var cls = 'sched-wk-block'
            + (t.isLab ? ' sched-wk-block--lab' : '')
            + (selectedTermId === t.id ? ' is-selected' : '');
          var aria = d.full + ' ' + t.timeStr + ', ' + t.subject + ', ' + t.tipTitle + ' (' + t.tip + '), ' + t.room;
          return (
            '<button type="button" class="' + cls + '" data-wk-term="' + t.id + '" style="top:' + top + 'px;height:' + height + 'px" aria-pressed="' + (selectedTermId === t.id ? 'true' : 'false') + '" aria-label="' + esc(aria) + '">'
            + '<span class="sched-wk-top"><span class="sched-wk-subj">' + esc(t.shortSubj) + '</span><span class="sched-wk-tip">' + esc(t.tip) + '</span></span>'
            + '<span class="sched-wk-time">' + esc(t.startLabel) + '</span>'
            + '<span class="sched-wk-room">' + esc(t.room) + '</span>'
            + '</button>'
          );
        }).join('');
        return '<div class="sched-wk-col" style="height:' + totalH + 'px;--wk-hour-px:' + HOUR_PX + 'px">' + blocks + '</div>';
      }).join('');

      var legendHtml =
        '<div class="sched-wk-legend">'
        + '<span class="sched-wk-legend-keys">'
        +   '<span class="sched-wk-legend-item"><span class="sched-wk-swatch"></span>Предавања</span>'
        +   '<span class="sched-wk-legend-item"><span class="sched-wk-swatch sched-wk-swatch--lab"></span>Вежбе</span>'
        + '</span>'
        + '<span>Додирни час за детаље</span>'
        + '</div>';

      var selTerm = allTerms.filter(function (t) { return t.id === selectedTermId; })[0] || null;
      var detailHtml = selTerm
        ? (
          '<div class="sched-wk-detail" data-kind="' + (selTerm.isLab ? 'lab' : 'lecture') + '" role="region" aria-live="polite">'
          + '<div class="sched-wk-detail-body">'
          +   '<span class="sched-wk-detail-title">' + esc(selTerm.subject) + ' · ' + esc(selTerm.tip) + ' (' + esc(selTerm.tipTitle) + ')</span>'
          +   '<span class="sched-wk-detail-meta">' + esc(selTerm.dayFull) + ' · ' + esc(selTerm.timeStr) + ' · Сала: ' + esc(selTerm.room) + '</span>'
          + '</div>'
          + '<button type="button" class="sched-wk-detail-close" data-wk-close="1" aria-label="Затвори детаље">×</button>'
          + '</div>'
        )
        : '';

      weekEl.innerHTML =
        '<div class="sched-wk-shell">'
        + headHtml
        + '<div class="sched-wk-body">' + axisHtml + colsHtml + '</div>'
        + legendHtml
        + '</div>'
        + detailHtml;
    }

    if (weekEl) {
      weekEl.addEventListener('click', function (ev) {
        var t = ev.target;
        if (!t || typeof t.closest !== 'function') return;
        if (t.closest('[data-wk-close]')) {
          selectedTermId = null;
          renderMobileWeek();
          return;
        }
        var blk = t.closest('[data-wk-term]');
        if (blk) {
          var id = blk.getAttribute('data-wk-term');
          selectedTermId = (selectedTermId === id) ? null : id;
          renderMobileWeek();
        }
      });
      renderMobileWeek();
    }

    // Mobile view switch: Недеља (default) | По дану
    function applyMobileView(mode, persist) {
      var m = (mode === 'day') ? 'day' : 'week';
      if (pageEl) pageEl.setAttribute('data-mobile-view', m);
      document.querySelectorAll('.sched-mview-btn[data-sched-mview]').forEach(function (btn) {
        var on = btn.getAttribute('data-sched-mview') === m;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (persist) writeStore(MVIEW_KEY, m);
    }

    var reqMv = params ? params.get('mobileview') : null;
    var initMv = (reqMv === 'day' || reqMv === 'week') ? reqMv : readStore(MVIEW_KEY, 'week');
    applyMobileView(initMv, false);

    document.querySelectorAll('.sched-mview-btn[data-sched-mview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyMobileView(btn.getAttribute('data-sched-mview'), true);
      });
    });

    // Button 1: Connect to calendar (WIP tooltip + toast)
    var addCalBtn = document.getElementById('sched-add-calendar-btn');
    if (addCalBtn) {
      addCalBtn.addEventListener('click', function () {
        showToast('Повезивање са календаром — функционалност у изради.');
      });
    }

    // Button 2: Export weekly timetable as standalone A4 Landscape PDF
    var exportBtn = document.getElementById('sched-export-pdf-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        try {
          var pdfBytes = buildSchedulePdf();
          triggerPdfDownload(pdfBytes, 'raspored-casova.pdf');
          showToast('Извезено у raspored-casova.pdf.');
        } catch (err) {
          showToast('Грешка при генерисању PDF документа.');
        }
      });
    }

    function buildSchedulePdf() {
      var W = 2200;
      var H = 1556;
      var M = 84;
      var contentW = W - M * 2;
      var fontStack = '"IBM Plex Sans", "Segoe UI", system-ui, Arial, sans-serif';

      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext('2d');

      // White paper + ETF Burgundy & Gold top bar
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8D1B26';
      ctx.fillRect(0, 0, W, 22);
      ctx.fillStyle = '#B3A368';
      ctx.fillRect(0, 22, W, 5);

      var userEl = document.querySelector('.menu-mobile .username, .user-menu-trigger');
      var studentId = userEl ? userEl.textContent.replace(/[▾\s]+/g, ' ').trim() : 'np240318d';
      var metaSpans = Array.prototype.slice.call(document.querySelectorAll('.meta span')).map(function (s) { return s.textContent.trim(); }).filter(Boolean);
      var now = new Date();
      var pad2 = function (n) { return String(n).padStart(2, '0'); };
      var exportedAt = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear() + '. ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());

      var y = M;
      ctx.fillStyle = '#6B585D';
      ctx.font = '600 21px ' + fontStack;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('ЕЛЕКТРОТЕХНИЧКИ ФАКУЛТЕТ УНИВЕРЗИТЕТА У БЕОГРАДУ · еСТУДЕНТ', M, y);

      y += 34;
      ctx.fillStyle = '#211417';
      ctx.font = '600 44px ' + fontStack;
      ctx.fillText('Распоред часова', M, y);

      y += 62;
      var metaBits = ['Студент: ' + studentId];
      if (metaSpans.length) metaBits.push('Семестар: ' + metaSpans.join(' '));
      metaBits.push('Укупно часова: ' + allTerms.length);
      metaBits.push('Датум извоза: ' + exportedAt);
      ctx.fillStyle = '#544146';
      ctx.font = '400 22px ' + fontStack;
      ctx.fillText(metaBits.join('   ·   '), M, y);

      // Weekly grid geometry
      var gridTop = M + 186;
      var headH = 56;
      var footerH = 74;
      var axisW = 104;
      var bodyH = H - M - footerH - gridTop - headH;
      var hoursSpan = Math.max(1, maxHour - minHour);
      var pxPerHr = bodyH / hoursSpan;
      var colW = (contentW - axisW) / days.length;

      // Grid header bar
      ctx.fillStyle = '#240C11';
      ctx.fillRect(M, gridTop, contentW, headH);
      ctx.fillStyle = '#FAF3F0';
      ctx.font = '600 21px ' + fontStack;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ВРЕМЕ', M + axisW / 2, gridTop + headH / 2 + 1);
      days.forEach(function (d, i) {
        ctx.fillText(d.full.toUpperCase(), M + axisW + i * colW + colW / 2, gridTop + headH / 2 + 1);
      });

      var bodyTop = gridTop + headH;

      // Time axis background
      ctx.fillStyle = '#F8F3EE';
      ctx.fillRect(M, bodyTop, axisW, bodyH);

      // Horizontal hour lines & time labels
      for (var h = minHour; h <= maxHour; h++) {
        var ly = bodyTop + (h - minHour) * pxPerHr;
        ctx.fillStyle = '#E4DAD5';
        ctx.fillRect(M, ly, contentW, 1.5);
        if (h < maxHour) {
          ctx.fillStyle = '#544146';
          ctx.font = '600 20px ' + fontStack;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(pad2(h) + ':00', M + axisW / 2, ly + 8);
        }
      }

      // Vertical column dividers
      ctx.fillStyle = '#DDD3CE';
      for (var c = 0; c <= days.length; c++) {
        var lx = M + axisW + c * colW;
        ctx.fillRect(lx, bodyTop, 1.5, bodyH);
      }

      // Render class blocks
      days.forEach(function (d, dIdx) {
        var colX = M + axisW + dIdx * colW;
        d.terms.forEach(function (t) {
          var by = bodyTop + ((t.startMin - minHour * 60) / 60) * pxPerHr + 4;
          var bh = Math.max(76, ((t.endMin - t.startMin) / 60) * pxPerHr - 8);
          var bx = colX + 10;
          var bw = colW - 20;

          // Card background + left accent bar
          ctx.fillStyle = t.isLab ? '#FFF6E2' : '#FBF0F1';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = t.isLab ? '#DFC27D' : '#E2B4BA';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = t.isLab ? '#875C12' : '#AC2430';
          ctx.fillRect(bx, by, 7, bh);

          // Time + Room header inside block
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#211417';
          ctx.font = '600 21px ' + fontStack;
          ctx.fillText(t.timeStr, bx + 18, by + 14);

          // Type pill on top-right
          ctx.textAlign = 'right';
          ctx.fillStyle = t.isLab ? '#6B480C' : '#8D1B26';
          ctx.font = '700 20px ' + fontStack;
          ctx.fillText(t.tip, bx + bw - 14, by + 14);

          // Subject code
          ctx.textAlign = 'left';
          ctx.fillStyle = '#211417';
          ctx.font = '600 26px ' + fontStack;
          ctx.fillText(t.subject, bx + 18, by + 48);

          // Room + Type subtitle
          ctx.fillStyle = '#544146';
          ctx.font = '400 20px ' + fontStack;
          ctx.fillText('Сала: ' + (t.room || '—') + '  ·  ' + t.tipTitle, bx + 18, by + 84);
        });
      });

      // Outer grid border
      ctx.strokeStyle = '#C7BBB6';
      ctx.lineWidth = 2;
      ctx.strokeRect(M, gridTop, contentW, headH + bodyH);

      // Footer + Legend
      var fy = H - M - 26;
      ctx.fillStyle = '#AC2430';
      ctx.fillRect(M, fy + 4, 14, 14);
      ctx.fillStyle = '#544146';
      ctx.font = '500 20px ' + fontStack;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Предавања (П)', M + 22, fy);

      ctx.fillStyle = '#875C12';
      ctx.fillRect(M + 205, fy + 4, 14, 14);
      ctx.fillStyle = '#544146';
      ctx.fillText('Вежбе (В)', M + 227, fy);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#6B585D';
      ctx.fillText('Генерисано из еСтудент портала (Електротехнички факултет) · Страна 1 / 1', W - M, fy);

      var jpegBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92));
      return assemblePdfFromJpegs([{ w: W, h: H, jpeg: jpegBytes }]);
    }
  }

  // --- Ispiti: 2-tab switcher (Испити | Резултати испита) ---
  function initIspitiTabs() {
    var tabBtns = Array.prototype.slice.call(document.querySelectorAll('.isp-main-tab[data-isp-tab]'));
    var panels = {
      exams: document.getElementById('isp-tab-panel-exams'),
      results: document.getElementById('isp-tab-panel-results')
    };
    if (!tabBtns.length || !panels.exams || !panels.results) return;

    function activateTab(key, updateUrl) {
      var target = (key === 'results' || key === 'rezultati') ? 'results' : 'exams';
      tabBtns.forEach(function (btn) {
        var on = btn.getAttribute('data-isp-tab') === target;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.setAttribute('tabindex', on ? '0' : '-1');
      });
      panels.exams.hidden = target !== 'exams';
      panels.results.hidden = target !== 'results';
      if (updateUrl && window.history && window.history.replaceState) {
        try {
          var u = new URL(window.location.href);
          if (target === 'results') u.searchParams.set('tab', 'rezultati');
          else u.searchParams.delete('tab');
          window.history.replaceState(null, '', u.toString());
        } catch (e) {}
      }
    }

    tabBtns.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-isp-tab'), true);
      });
      btn.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'Home' && ev.key !== 'End') return;
        ev.preventDefault();
        var nextIdx = idx;
        if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabBtns.length;
        else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
        else if (ev.key === 'Home') nextIdx = 0;
        else if (ev.key === 'End') nextIdx = tabBtns.length - 1;
        tabBtns[nextIdx].focus();
        activateTab(tabBtns[nextIdx].getAttribute('data-isp-tab'), true);
      });
    });

    var reqTab = params ? (params.get('tab') || '').toLowerCase() : '';
    var hashTab = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    var initTab = (reqTab === 'rezultati' || reqTab === 'results' || hashTab === 'rezultati') ? 'results' : 'exams';
    activateTab(initTab, false);
  }

  var pageName = document.body.getAttribute('data-page');
  if (pageName === 'obavestenja') initObavestenjaPage();
  if (pageName === 'rezultati-ispita') initRezultatiPage();
  if (pageName === 'raspored-casova') {
    initRasporedSearch();
    initRasporedWeekAndTools();
  }
  if (pageName === 'ispiti') {
    initIspitiTabs();
    initIspitiCalendar();
    initRezultatiPage();
  }

  // Inject compact palette picker into desktop sidebar & mobile account drawer
  function makePalettePicker(idSuffix) {
    var wrap = document.createElement('div');
    wrap.className = 'palette-picker-wrap';
    var lbl = document.createElement('label');
    lbl.className = 'palette-picker-label';
    lbl.setAttribute('for', 'palette-select-' + idSuffix);
    lbl.textContent = 'Палета боја';
    var sel = document.createElement('select');
    sel.className = 'palette-select';
    sel.id = 'palette-select-' + idSuffix;
    sel.setAttribute('aria-label', 'Палета боја');
    PALETTES.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      if (p.id === activePalette) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      applyPalette(sel.value, true);
    });
    wrap.appendChild(lbl);
    wrap.appendChild(sel);
    return wrap;
  }
  var desktopMenu = document.querySelector('.menu-desktop');
  if (desktopMenu && !desktopMenu.querySelector('.palette-select')) {
    desktopMenu.appendChild(makePalettePicker('desktop'));
  }

  // Mobile header palette switcher button (next to light/dark theme toggle) — replaces side-menu dropdown
  var headerThemeBtn = document.querySelector('.header .theme-toggle');
  if (headerThemeBtn && headerThemeBtn.parentElement && !headerThemeBtn.parentElement.querySelector('.palette-header-wrap')) {
    var phWrap = document.createElement('div');
    phWrap.className = 'palette-header-wrap';

    var curFound = PALETTES.filter(function (p) { return p.id === activePalette; })[0] || PALETTES[0];
    var pBtn = document.createElement('button');
    pBtn.type = 'button';
    pBtn.className = 'palette-toggle-btn';
    pBtn.setAttribute('aria-haspopup', 'menu');
    pBtn.setAttribute('aria-expanded', 'false');
    pBtn.setAttribute('aria-label', 'Палета боја: ' + curFound.label);
    pBtn.setAttribute('title', 'Палета боја: ' + curFound.label);
    pBtn.innerHTML =
      '<svg aria-hidden="true" fill="none" height="20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" viewBox="0 0 24 24" width="20">'
      + '<path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 2.5-2.5c0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5a1.5 1.5 0 0 1 1.5-1.5H18a3 3 0 0 0 3-3A8 8 0 0 0 12 3z"></path>'
      + '<circle cx="7.5" cy="11.5" fill="currentColor" r="1.15" stroke="none"></circle>'
      + '<circle cx="10.2" cy="7.8" fill="currentColor" r="1.15" stroke="none"></circle>'
      + '<circle cx="14.6" cy="7.8" fill="currentColor" r="1.15" stroke="none"></circle>'
      + '<circle cx="16.8" cy="11.2" fill="currentColor" r="1.15" stroke="none"></circle>'
      + '</svg>';

    var pop = document.createElement('div');
    pop.className = 'palette-popover';
    pop.setAttribute('role', 'menu');
    pop.setAttribute('aria-label', 'Избор палете боја');
    pop.hidden = true;

    var popTitle = document.createElement('div');
    popTitle.className = 'palette-popover-title';
    popTitle.textContent = 'Палета боја';
    pop.appendChild(popTitle);

    PALETTES.forEach(function (p) {
      var optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.className = 'palette-option-btn' + (p.id === activePalette ? ' active' : '');
      optBtn.setAttribute('role', 'menuitemradio');
      optBtn.setAttribute('aria-checked', p.id === activePalette ? 'true' : 'false');
      optBtn.setAttribute('data-palette-id', p.id);

      var swPair = document.createElement('span');
      swPair.className = 'palette-swatch-pair';
      swPair.setAttribute('aria-hidden', 'true');
      (p.sw || [p.themeColor, '#FFFFFF']).forEach(function (hex) {
        var dot = document.createElement('span');
        dot.className = 'palette-swatch-dot';
        dot.style.backgroundColor = hex;
        swPair.appendChild(dot);
      });

      var nm = document.createElement('span');
      nm.className = 'palette-option-name';
      nm.textContent = p.label;

      var chk = document.createElement('span');
      chk.className = 'palette-option-check';
      chk.setAttribute('aria-hidden', 'true');
      chk.textContent = p.id === activePalette ? '✓' : '';

      optBtn.appendChild(swPair);
      optBtn.appendChild(nm);
      optBtn.appendChild(chk);

      optBtn.addEventListener('click', function () {
        applyPalette(p.id, true);
        pop.hidden = true;
        pBtn.setAttribute('aria-expanded', 'false');
        pBtn.focus();
      });
      pop.appendChild(optBtn);
    });

    function closePalettePop(refocus) {
      if (pop.hidden) return;
      pop.hidden = true;
      pBtn.setAttribute('aria-expanded', 'false');
      if (refocus) pBtn.focus();
    }

    pBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var nextOpen = pop.hidden;
      pop.hidden = !nextOpen;
      pBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    });

    document.addEventListener('click', function (ev) {
      if (!pop.hidden && !phWrap.contains(ev.target)) closePalettePop(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !pop.hidden) closePalettePop(true);
    });

    phWrap.appendChild(pBtn);
    phWrap.appendChild(pop);
    headerThemeBtn.parentElement.insertBefore(phWrap, headerThemeBtn);
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key === PALETTE_KEY && ev.newValue) {
      try {
        var v = ev.newValue.charAt(0) === '"' ? JSON.parse(ev.newValue) : ev.newValue;
        if (isKnownPalette(v)) applyPalette(v, false);
      } catch (e) {}
    }
  });

  // Theme toggle in the prototype
  document.querySelectorAll('.theme-toggle').forEach(function (toggle) {
    toggle.addEventListener('click', function () {
      effective = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', effective);
      toggle.setAttribute('aria-label', effective === 'dark' ? 'Тема: Тамна' : 'Тема: Светла');
      toggle.setAttribute('title', effective === 'dark' ? 'Тема: Тамна' : 'Тема: Светла');
      setLogo('img.logo.logo-desktop', 'logo.png', 'logo-dark.png');
      setLogo('img.logo.logo-mobile', 'logo-mobile-dark.png', 'logo-mobile-dark.png');
    });
  });

  try {
    if (window.parent && window.parent !== window) {
      var slug = window.location.pathname.split('/').pop().replace(/\.html$/i, '');
      window.parent.postMessage({ type: 'estudent-snapshot', slug: slug, themeMode: themeMode, palette: activePalette }, '*');
    }
  } catch (e) {}
})();
