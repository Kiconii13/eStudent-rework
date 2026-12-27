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
    var directAction = hasClosest ? t.closest('[data-action="potvrdi"], [data-action="aktivnosti"]') : null;
    if (directAction) {
      var da = directAction.getAttribute('data-action');
      if (da === 'potvrdi') {
        showToast('Потврда изласка није доступна у локалном прототипу.');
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
    { title: 'Испити', items: [
      { label: 'Резултати испита', href: 'rezultati-ispita.html' },
      { label: 'Испитни рокови', href: 'ispitni-rokovi.html' }
    ]},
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

  var pageName = document.body.getAttribute('data-page');
  if (pageName === 'obavestenja') initObavestenjaPage();
  if (pageName === 'rezultati-ispita') initRezultatiPage();
  if (pageName === 'raspored-casova') initRasporedSearch();

  // Theme toggle in the prototype
  document.querySelectorAll('.theme-toggle').forEach(function (toggle) {
    toggle.addEventListener('click', function () {
      effective = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', effective);
      toggle.setAttribute('aria-label', effective === 'dark' ? 'Тема: Тамна' : 'Тема: Светла');
      toggle.setAttribute('title', effective === 'dark' ? 'Тема: Тамна' : 'Тема: Светла');
      setLogo('img.logo.logo-desktop', 'logo.png', 'logo-dark.png');
      setLogo('img.logo.logo-mobile', 'logo-mobile.png', 'logo-mobile-dark.png');
    });
  });

  try {
    if (window.parent && window.parent !== window) {
      var slug = window.location.pathname.split('/').pop().replace(/\.html$/i, '');
      window.parent.postMessage({ type: 'estudent-snapshot', slug: slug, themeMode: themeMode }, '*');
    }
  } catch (e) {}
})();
