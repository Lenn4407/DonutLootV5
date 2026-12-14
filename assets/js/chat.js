/* ===== Initial page load: reveal skeletons after a minimum shimmer ===== */
(function () {
  var MIN_SKELETON_MS = 700;
  var startTime = Date.now();

  function revealContent() {
    document.body.classList.remove('is-loading');
  }

  function scheduleReveal() {
    var elapsed = Date.now() - startTime;
    var remaining = Math.max(0, MIN_SKELETON_MS - elapsed);
    setTimeout(revealContent, remaining);
  }

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      document.body.classList.remove('is-loading');
    }
  });

  if (document.readyState === 'complete') {
    scheduleReveal();
  } else {
    window.addEventListener('load', scheduleReveal);
  }
})();

/* ===== Chat panel toggle ===== */
(function () {
  var chatToggles = document.querySelectorAll('.site-chat-toggle, .mobile-tab-chat-toggle');
  var chatPanel = document.querySelector('.site-chat');
  var pageShift = document.querySelector('.page-shift');
  var CHAT_CONNECT_MS = 900;
  var connectedOnce = false;

  function connectChat() {
    if (connectedOnce || !chatPanel) return;
    connectedOnce = true;
    chatPanel.classList.add('is-connecting');
    setTimeout(function () {
      chatPanel.classList.remove('is-connecting');
    }, CHAT_CONNECT_MS);
  }

  if (chatToggles.length && chatPanel) {
    chatToggles.forEach(function (toggle) {
      toggle.addEventListener('click', function () {
        var isOpen = chatPanel.classList.toggle('is-open');
        chatToggles.forEach(function (t) {
          t.classList.toggle('is-open', isOpen);
          t.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (t.hasAttribute('aria-pressed')) {
            t.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
          }
        });
        if (pageShift) {
          pageShift.classList.toggle('is-chat-open', isOpen);
        }
        if (isOpen) {
          connectChat();
        }
      });
    });
  }
})();

/* ===== Chat rules modal ===== */
(function () {
  var rulesBtn = document.getElementById('chatRulesBtn');
  var rulesOverlay = document.getElementById('chatRulesOverlay');
  if (!rulesBtn || !rulesOverlay) return;

  var closeBtn = rulesOverlay.querySelector('[data-chat-rules-close]');

  function closeRules() {
    rulesOverlay.classList.remove('is-open');
    rulesBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  function openRules() {
    rulesOverlay.classList.add('is-open');
    rulesBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  rulesBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    openRules();
  });

  closeBtn.addEventListener('click', closeRules);

  rulesOverlay.addEventListener('click', function (e) {
    if (e.target === rulesOverlay) closeRules();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeRules();
  });
})();

/*
 * ===== Global, event-delegated page behaviors =====
 * These used to live in duplicated inline <script> blocks on every page,
 * bound directly to elements that get replaced during client-side page
 * navigation. Because they queried elements once at load time, they went
 * stale (or threw) as soon as you navigated away with the AJAX router
 * below. Delegating from `document` means they keep working no matter
 * how many times the page content underneath gets swapped out.
 */
(function () {
  function openSignInModal() {
    var overlay = document.getElementById('auth-modal-overlay');
    if (!overlay) return;
    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeSignInModal() {
    var overlay = document.getElementById('auth-modal-overlay');
    if (!overlay) return;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('.sign-in-btn, .js-open-signin')) {
      openSignInModal();
      return;
    }
    if (e.target.closest('[data-modal-close]')) {
      closeSignInModal();
      return;
    }
    if (e.target.id === 'auth-modal-overlay') {
      closeSignInModal();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSignInModal();
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-faq-toggle]');
    if (!btn) return;
    var isOpen = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    var answerWrap = btn.nextElementSibling;
    if (answerWrap) {
      if (isOpen) {
        answerWrap.setAttribute('inert', '');
      } else {
        answerWrap.removeAttribute('inert');
      }
    }
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.battles-sort-btn');
    if (!btn) return;
    var group = btn.closest('.battles-header-actions') || document;
    group.querySelectorAll('.battles-sort-btn').forEach(function (b) {
      b.classList.remove('battles-sort-active');
    });
    btn.classList.add('battles-sort-active');
  });

  document.addEventListener('submit', function (e) {
    if (e.target.closest('.hero-email-form')) {
      e.preventDefault();
    }
  });
})();

/* ===== Auth state management ===== */
(function () {
  var authArea = document.getElementById('auth-area');
  var userArea = document.getElementById('user-area');
  var avatarBtn = document.getElementById('user-avatar-btn');

  if (!authArea || !userArea) return;

  function showLoggedIn(user) {
    authArea.style.display = 'none';
    authArea.classList.add('hidden');
    userArea.style.display = '';
    userArea.removeAttribute('style');
    userArea.classList.remove('hidden');
    if (avatarBtn && user.avatar) {
      avatarBtn.style.backgroundImage = 'url(' + user.avatar + ')';
    }
    if (avatarBtn && user.username) {
      avatarBtn.title = user.username;
      avatarBtn.setAttribute('aria-label', user.username + "'s profile");
    }
  }

  function showLoggedOut() {
    authArea.style.display = '';
    authArea.removeAttribute('style');
    authArea.classList.remove('hidden');
    userArea.style.display = 'none';
    userArea.classList.add('hidden');
  }

  fetch('/api/auth/me', { credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data.user) {
        showLoggedIn(data.user);
      } else {
        showLoggedOut();
      }
    })
    .catch(function () {
      showLoggedOut();
    });

  document.addEventListener('click', function (e) {
    var inventoryBtn = e.target.closest('[aria-label="Inventory"]');
    if (inventoryBtn) {
      var group = inventoryBtn.closest('.group');
      if (group) {
        var wasOpen = group.hasAttribute('data-open');
        document.querySelectorAll('.group[data-open]').forEach(function (g) {
          g.removeAttribute('data-open');
        });
        if (!wasOpen) {
          group.setAttribute('data-open', '');
        }
      }
      return;
    }

    var profileBtn = e.target.closest('#user-avatar-btn');
    if (profileBtn) {
      var group = profileBtn.closest('.group');
      if (group) {
        var wasOpen = group.hasAttribute('data-open');
        document.querySelectorAll('.group[data-open]').forEach(function (g) {
          g.removeAttribute('data-open');
        });
        if (!wasOpen) {
          group.setAttribute('data-open', '');
        }
      }
      return;
    }

    var notifBtn = e.target.closest('[aria-label="Notifications"]');
    if (notifBtn) {
      var group = notifBtn.closest('.group');
      if (group) {
        var wasOpen = group.hasAttribute('data-open');
        document.querySelectorAll('.group[data-open]').forEach(function (g) {
          g.removeAttribute('data-open');
        });
        if (!wasOpen) {
          group.setAttribute('data-open', '');
        }
      }
      return;
    }

    if (!e.target.closest('.group, .relative')) {
      document.querySelectorAll('.group[data-open]').forEach(function (g) {
        g.removeAttribute('data-open');
      });
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.group[data-open]').forEach(function (g) {
        g.removeAttribute('data-open');
      });
    }
  });
})();

/* ===== Client-side page navigation ===== */
(function () {
  var MIN_NAV_MS = 1100;
  var SETTLE_MS = 350;
  var prefetchCache = {};

  function prefetchOrNull(url) {
    return fetch(url, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.text() : null; })
      .catch(function () { return null; });
  }

  function prefetch(url) {
    if (prefetchCache[url]) return;
    prefetchCache[url] = prefetchOrNull(url);
  }

  function runScripts(root) {
    root.querySelectorAll('script').forEach(function (old) {
      var s = document.createElement('script');
      s.textContent = old.textContent;
      old.replaceWith(s);
    });
  }

  function reAuth() {
    var a = document.getElementById('auth-area');
    var u = document.getElementById('user-area');
    var av = document.getElementById('user-avatar-btn');
    if (!a || !u) return;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.user) {
          a.style.display = 'none';
          a.classList.add('hidden');
          u.style.display = '';
          u.removeAttribute('style');
          u.classList.remove('hidden');
          if (av && data.user.avatar) {
            av.style.backgroundImage = 'url(' + data.user.avatar + ')';
          }
          if (av && data.user.username) {
            av.title = data.user.username;
            av.setAttribute('aria-label', data.user.username + "'s profile");
          }
        } else {
          a.style.display = '';
          a.removeAttribute('style');
          a.classList.remove('hidden');
          u.style.display = 'none';
          u.classList.add('hidden');
        }
      })
      .catch(function () {
        a.style.display = '';
        a.removeAttribute('style');
        a.classList.remove('hidden');
        u.style.display = 'none';
        u.classList.add('hidden');
      });
  }

  function navigateTo(url) {
    var startTime = Date.now();
    document.body.classList.add('is-loading');
    pageShift.classList.add('page-transition');

    var pending = prefetchCache[url] || prefetchOrNull(url);
    delete prefetchCache[url];

    pending.then(function (html) {
      if (!html) {
        window.location.href = url;
        return;
      }

      var newDoc = new DOMParser().parseFromString(html, 'text/html');
      var newShift = newDoc.body.querySelector('.page-shift');
      if (!newShift) {
        window.location.href = url;
        return;
      }

      var elapsed = Date.now() - startTime;
      var swapDelay = Math.max(0, SETTLE_MS - elapsed);

      setTimeout(function () {
        document.title = newDoc.title || document.title;

        var currentShift = pageShift;
        currentShift.innerHTML = newShift.innerHTML;
        runScripts(currentShift);

        history.pushState({}, '', url);
        window.scrollTo(0, 0);

        reAuth();

        void currentShift.offsetHeight;

        requestAnimationFrame(function () {
          pageShift.classList.remove('page-transition');
        });

        var totalElapsed = Date.now() - startTime;
        var revealDelay = Math.max(0, MIN_NAV_MS - totalElapsed);
        setTimeout(function () {
          document.body.classList.remove('is-loading');
        }, revealDelay);
      }, swapDelay);
    }).catch(function () {
      document.body.classList.remove('is-loading');
      window.location.href = url;
    });

    setTimeout(function () {
      document.body.classList.remove('is-loading');
    }, 5000);
  }

  var pageShift = document.querySelector('.page-shift');
  if (!pageShift) return;

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || a.origin !== location.origin) return;
    if (a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.closest('.mobile-tab-bar, .mobile-tab-item')) return;
    if (a.getAttribute('href') === location.pathname) return;

    e.preventDefault();
    navigateTo(a.getAttribute('href'));
  });

  window.addEventListener('popstate', function () {
    navigateTo(location.href);
  });

  document.querySelectorAll('.nav-pill').forEach(function (el) {
    var href = el.getAttribute('href');
    if (href && !href.startsWith('http')) {
      el.addEventListener('mouseenter', function () { prefetch(href); }, { once: true });
    }
  });
})();
