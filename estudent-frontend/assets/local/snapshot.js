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

  // Global click delegation
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var disabledCard = t && t.closest ? t.closest('[aria-disabled="true"]') : null;
    if (disabledCard) {
      ev.preventDefault();
      showToast('Ова страница није доступна у локалном прототипу.');
      return;
    }
    var local = t && t.closest ? t.closest('[data-local-href]') : null;
    if (local) {
      ev.preventDefault();
      var href = local.getAttribute('data-local-href');
      if (href) window.location.href = withThemeMode(href);
      return;
    }
    var unavailable = t && t.closest ? t.closest('a[data-unavailable]') : null;
    if (unavailable) {
      ev.preventDefault();
      showToast('Ова страница није доступна у локалном прототипу.');
      return;
    }
    var anchor = t && t.closest ? t.closest('a[href]') : null;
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

  // Initial sync of unread notice badges across all pages
  syncNoticeBadges(getUnreadIds().length);
  window.addEventListener('storage', function (ev) {
    if (ev.key === UNREAD_KEY) syncNoticeBadges(getUnreadIds().length);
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
    var densityBtns = Array.prototype.slice.call(document.querySelectorAll('[data-rez-density]'));
    var distPills = Array.prototype.slice.call(document.querySelectorAll('[data-dist-grade]'));
    var footerBar = panels.passed.querySelector('.footer-bar');

    var DENSITY_KEY = 'estudent.rez.density.v1';
    var PAGESIZE_KEY = 'estudent.rez.pageSize.v1';
    var storedDensity = readStore(DENSITY_KEY, 'comfortable');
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

    function gradeBadgeInfo(raw) {
      var g = (raw || '').trim();
      if (g === '10' || g === '9' || g === '8' || g === '7' || g === '6') return { cls: 'grade-badge--' + g, key: g, num: parseInt(g, 10) };
      if (g === '5') return { cls: 'grade-badge--fail', key: '5', num: 5 };
      return { cls: 'grade-badge--ni', key: 'ni', num: 0 };
    }

    function setupPanelData(kind, secondaryIndices) {
      var panel = panels[kind];
      var tc = panel.querySelector('.table-container');
      var table = tc.querySelector('table.simple-table');
      var tbody = table.querySelector('tbody');
      var cardList = tc.querySelector('.card-list');
      var ths = Array.prototype.slice.call(table.querySelectorAll('thead th'));
      var trs = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
      var cards = Array.prototype.slice.call(cardList.querySelectorAll('.card'));

      // Mark secondary columns on header for 1280px responsive hiding
      secondaryIndices.forEach(function (ci) {
        if (ths[ci]) ths[ci].classList.add('col-secondary');
      });

      // Bind interactive sorting on relevant headers
      var colSortMap = (kind === 'passed')
        ? { 3: 'name', 7: 'grade', 8: 'ects', 10: 'date' }
        : { 3: 'name', 6: 'date', 7: 'grade' };
      Object.keys(colSortMap).forEach(function (ciStr) {
        var ci = parseInt(ciStr, 10);
        var th = ths[ci];
        if (!th) return;
        th.classList.add('sortable');
        th.setAttribute('tabindex', '0');
        th.setAttribute('role', 'button');
        th.setAttribute('data-sort-key', colSortMap[ciStr]);
        function onSort() {
          var key = colSortMap[ciStr];
          var cur = state.sort;
          var next = (key === 'name')
            ? 'name-asc'
            : (cur === key + '-desc' ? key + '-asc' : key + '-desc');
          state.sort = next;
          if (sortSelect) sortSelect.value = next;
          updateAll();
        }
        th.addEventListener('click', onSort);
        th.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSort();
          }
        });
      });

      var items = trs.map(function (tr, i) {
        var tds = Array.prototype.slice.call(tr.querySelectorAll('td'));
        var card = cards[i] || null;
        tr.setAttribute('data-row-idx', String(i));
        if (card) card.setAttribute('data-row-idx', String(i));

        var gradeIdx = 7;
        var dateIdx = (kind === 'passed') ? 10 : 6;
        var sessionIdx = (kind === 'passed') ? 9 : 8;
        var ectsIdx = (kind === 'passed') ? 8 : -1;
        var code = tds[2] ? tds[2].textContent.trim() : '';
        var name = tds[3] ? tds[3].textContent.trim() : '';
        var gradeRaw = tds[gradeIdx] ? tds[gradeIdx].textContent.trim() : '';
        var session = tds[sessionIdx] ? tds[sessionIdx].textContent.trim() : '';
        var dateStr = tds[dateIdx] ? tds[dateIdx].textContent.trim() : '';
        var ectsVal = ectsIdx !== -1 && tds[ectsIdx] ? parseFloat(tds[ectsIdx].textContent.trim().replace(',', '.')) || 0 : 0;
        var signedBy = (kind === 'passed' ? tds[11] : tds[9]);
        var signedStr = signedBy ? signedBy.textContent.trim() : '';
        var gInfo = gradeBadgeInfo(gradeRaw);

        // Wrap grade in color-coded badge inside desktop table cell
        if (tds[gradeIdx]) {
          tds[gradeIdx].innerHTML = '<span class="grade-badge ' + gInfo.cls + '">' + gradeRaw + '</span>';
        }
        // Wrap grade in mobile card
        if (card) {
          card.querySelectorAll('.card-primary .card-field').forEach(function (cf) {
            var lbl = cf.querySelector('.card-label');
            var val = cf.querySelector('.card-value');
            if (lbl && val && lbl.textContent.trim() === 'Оцена') {
              val.innerHTML = '<span class="grade-badge ' + gInfo.cls + '">' + gradeRaw + '</span>';
            }
          });
        }

        // Tag secondary cells & build expandable detail row for 769-1439px
        var detailItems = [];
        secondaryIndices.forEach(function (ci) {
          if (tds[ci]) {
            tds[ci].classList.add('col-secondary');
            var lbl = ths[ci] ? ths[ci].textContent.replace(/[↕↑↓]/g, '').trim() : '';
            var val = tds[ci].textContent.trim();
            detailItems.push({ label: lbl, value: val });
          }
        });

        var detailRow = document.createElement('tr');
        detailRow.className = 'rez-detail-row';
        detailRow.hidden = true;
        var dTd = document.createElement('td');
        dTd.colSpan = Math.max(1, ths.length - secondaryIndices.length);
        var dGrid = document.createElement('div');
        dGrid.className = 'rez-detail-grid';
        detailItems.forEach(function (di) {
          var box = document.createElement('div');
          box.className = 'rez-detail-item';
          box.innerHTML = '<span class="rez-detail-label"></span><span class="rez-detail-value"></span>';
          box.querySelector('.rez-detail-label').textContent = di.label;
          box.querySelector('.rez-detail-value').textContent = di.value;
          dGrid.appendChild(box);
        });
        dTd.appendChild(dGrid);
        detailRow.appendChild(dTd);

        var actionsInner = tr.querySelector('.actions-inner');
        if (actionsInner) {
          var expBtn = document.createElement('button');
          expBtn.type = 'button';
          expBtn.className = 'rez-expand-btn';
          expBtn.setAttribute('aria-expanded', 'false');
          expBtn.setAttribute('aria-label', 'Детаљи — ' + name);
          expBtn.setAttribute('title', 'Детаљи');
          expBtn.textContent = '▸';
          expBtn.addEventListener('click', function () {
            var open = expBtn.getAttribute('aria-expanded') !== 'true';
            expBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            detailRow.hidden = !open;
          });
          actionsInner.insertBefore(expBtn, actionsInner.firstChild);
        }

        return {
          idx: i,
          tr: tr,
          detailRow: detailRow,
          card: card,
          code: code,
          name: name,
          gradeKey: gInfo.key,
          gradeNum: gInfo.num,
          session: session,
          year: (session.split(' ')[0] || ''),
          dateTs: parseSrDate(dateStr),
          ects: ectsVal,
          haystack: normSr(code + ' ' + name + ' ' + session + ' ' + signedStr + ' ' + gradeRaw)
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

    var dsPassed = setupPanelData('passed', [4, 5, 11, 12]);
    var dsFailed = setupPanelData('failed', [4, 5, 9]);

    // Populate specific session options
    if (sessionSelect) {
      var seenSessions = {};
      dsPassed.items.concat(dsFailed.items).forEach(function (it) {
        if (it.session) seenSessions[it.session] = true;
      });
      Object.keys(seenSessions).sort().reverse().forEach(function (s) {
        var opt = document.createElement('option');
        opt.value = 'session:' + s;
        opt.textContent = s;
        sessionSelect.appendChild(opt);
      });
    }

    function applyDensity(d) {
      var mode = (d === 'compact') ? 'compact' : 'comfortable';
      page.setAttribute('data-density', mode);
      densityBtns.forEach(function (b) {
        var on = b.getAttribute('data-rez-density') === mode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    applyDensity(storedDensity);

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
        if (sortKey === 'grade-desc') return b.gradeNum - a.gradeNum || b.dateTs - a.dateTs;
        if (sortKey === 'grade-asc') return a.gradeNum - b.gradeNum || b.dateTs - a.dateTs;
        if (sortKey === 'name-asc') return a.name.localeCompare(b.name, 'sr');
        if (sortKey === 'ects-desc') return b.ects - a.ects || b.dateTs - a.dateTs;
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
          it.detailRow.hidden = true;
          var eb = it.tr.querySelector('.rez-expand-btn');
          if (eb) eb.setAttribute('aria-expanded', 'false');
        }
        ds.tbody.appendChild(it.tr);
        ds.tbody.appendChild(it.detailRow);
        if (it.card) {
          it.card.hidden = !vis;
          ds.cardList.appendChild(it.card);
        }
      });
      ds.items.forEach(function (it) {
        if (!matchedSet[it.idx]) {
          it.tr.hidden = true;
          it.detailRow.hidden = true;
          if (it.card) it.card.hidden = true;
        }
      });

      ds.emptyBox.hidden = filtered.length > 0;
      ds.table.hidden = filtered.length === 0;
      ds.cardList.hidden = filtered.length === 0;

      // Update sortable header indicators
      ds.ths.forEach(function (th) {
        var sk = th.getAttribute('data-sort-key');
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
      panels.external.hidden = !(state.tab === 'external' || state.tab === 'all');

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

    densityBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-rez-density');
        writeStore(DENSITY_KEY, mode);
        applyDensity(mode);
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

  var pageName = document.body.getAttribute('data-page');
  if (pageName === 'obavestenja') initObavestenjaPage();
  if (pageName === 'rezultati-ispita') initRezultatiPage();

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
