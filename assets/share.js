/* Korea Now — share buttons, copy links and deep-link restore.
   Used by index.html, ko.html and every guide page. No dependencies.
   URL keys:  ?spot=<id>  ?fx=USD&amt=100&dir=in|out  ?tax=150000
              ?route=<fromId>,<toId>&band=day|n20|n40  ?fq=<address>&tq=<address>
*/
(function () {
  'use strict';

  var lang = (document.documentElement.getAttribute('lang') || 'en').slice(0, 2).toLowerCase();
  var KO = lang === 'ko';

  var T = KO ? {
    share: '공유',
    shareResult: '결과 공유',
    copy: '링크 복사',
    copied: '링크를 복사했어요',
    copiedSummary: '한 줄 요약과 링크를 복사했어요',
    sharePlace: '이 장소 공유',
    sheetTitle: '이 카드를 보내기',
    native: '공유하기',
    sharePage: '이 가이드 공유',
    restored: '공유 링크로 열었어요',
    customNote: '목록에서 출발지·도착지를 골라야 정확한 링크가 만들어져요.',
    shareFail: '공유를 열 수 없어 링크를 복사했어요',
    on: 'Korea Now'
  } : {
    share: 'Share',
    shareResult: 'Share result',
    copy: 'Copy link',
    copied: 'Link copied',
    copiedSummary: 'Copied the summary and the link',
    sharePlace: 'Share this place',
    sheetTitle: 'Send this card',
    native: 'Share…',
    sharePage: 'Share this guide',
    restored: 'Opened from a shared link',
    customNote: 'Pick a stop from the list to build an exact link.',
    shareFail: 'Sharing was unavailable — the link is copied',
    on: 'Korea Now'
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function icon(name) {
    if (name === 'copy') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>';
    if (name === 'check') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.7l6.8-4.4M8.6 13.3l6.8 4.4"/></svg>';
  }

  /* ---------- toast ---------- */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'kn-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  /* ---------- clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && location.protocol === 'https:') {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function currentUrl(params) {
    var u = new URL(location.href);
    u.hash = '';
    Object.keys(params || {}).forEach(function (k) {
      var v = params[k];
      if (v === null || v === undefined || v === '') u.searchParams.delete(k);
      else u.searchParams.set(k, v);
    });
    return u.toString();
  }

  function shareLink(opts) {
    var payload = { title: opts.title || document.title, text: opts.text || '', url: opts.url };
    if (navigator.share) {
      navigator.share(payload).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(opts.text ? opts.text + ' ' + opts.url : opts.url).then(function () { toast(T.shareFail); });
      });
      return;
    }
    copyText(opts.text ? opts.text + ' ' + opts.url : opts.url).then(function (ok) {
      toast(ok ? (opts.text ? T.copiedSummary : T.copied) : T.copied);
    });
  }

  /* ---------- helpers ---------- */
  function num(s) { var v = parseFloat(String(s == null ? '' : s).replace(/[^0-9.]/g, '')); return isFinite(v) ? v : 0; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function shortLabel(text) { return clean(String(text || '').split('·')[0]); }

  function scrollTo(el) {
    if (!el) return;
    var head = document.querySelector('.head');
    var offset = (head ? head.getBoundingClientRect().height : 0) + 16;
    var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
    try { window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
    catch (e) { window.scrollTo(0, Math.max(0, y)); }
  }

  /* ---------- FX ---------- */
  function fxState() {
    var sel = $('#fxCurrency'), input = $('#fxAmount'), out = $('#fxResult');
    var dirBtn = $('.kn-seg button[aria-pressed="true"]');
    return {
      code: sel ? sel.value : 'USD',
      amt: input ? input.value : '',
      out: out ? clean(out.textContent) : '',
      dir: dirBtn ? dirBtn.getAttribute('data-dir') : 'in'
    };
  }
  function fxShare() {
    var s = fxState();
    var n = num(s.amt);
    var url = currentUrl({ fx: s.code, amt: String(n), dir: s.dir, tax: null, route: null, band: null, fq: null, tq: null, spot: null });
    var text = s.dir === 'out'
      ? '₩' + fmt(n) + ' ≈ ' + s.out + ' on ' + T.on
      : fmt(n) + ' ' + s.code + ' ≈ ' + s.out + ' on ' + T.on;
    return { title: 'Korea Now — money & exchange', text: text, url: url };
  }

  /* ---------- tax refund ---------- */
  function taxShare() {
    var input = $('#taxAmount'), refund = $('#taxRefund');
    var amt = num(input ? input.value : 0);
    var back = refund ? clean(refund.textContent) : '';
    var url = currentUrl({ tax: String(amt), fx: null, amt: null, dir: null, route: null, band: null, fq: null, tq: null, spot: null });
    var text = '₩' + fmt(amt) + ' receipt → ' + back + ' back on ' + T.on;
    return { title: 'Korea Now — tax refund calculator', text: text, url: url };
  }

  /* ---------- route & taxi ---------- */
  function routeShare() {
    var fromSel = $('#fromSel'), toSel = $('#toSel');
    if (!fromSel || !toSel) return null;
    var from = fromSel.value, to = toSel.value;
    var bandBtn = $('.rt-seg button[aria-pressed="true"]');
    var band = bandBtn ? bandBtn.getAttribute('data-band') : 'day';
    var params = { route: null, band: band, fx: null, amt: null, dir: null, tax: null, spot: null };
    if (from.indexOf('__custom_') === 0 || to.indexOf('__custom_') === 0) {
      var fq = ($('#fromQuery') && $('#fromQuery').value) || '';
      var tq = ($('#toQuery') && $('#toQuery').value) || '';
      if (!fq || !tq) { toast(T.customNote); return null; }
      params.fq = fq; params.tq = tq;
    } else {
      params.route = from + ',' + to;
      params.fq = null; params.tq = null;
    }
    var fareEl = $('#routeOut .rt-big');
    var fare = fareEl && fareEl.childNodes.length ? clean(fareEl.childNodes[0].textContent) : '';
    var pair = '';
    var place = $('#routeOut .rt-place');
    if (place) {
      var bs = $$('b', place);
      if (bs.length >= 2) pair = clean(bs[0].textContent) + ' → ' + clean(bs[1].textContent);
      else pair = clean(place.textContent);
    }
    if (!pair) pair = shortLabel(fromSel.selectedOptions[0].textContent) + ' → ' + shortLabel(toSel.selectedOptions[0].textContent);
    var text = pair + (fare ? ' — taxi ' + fare : '') + ' on ' + T.on;
    return { title: 'Korea Now — route & taxi meter', text: text, url: currentUrl(params) };
  }

  /* ---------- page share ---------- */
  function pageShare(box) {
    var t = box.getAttribute('data-share-text') || document.title.split('|')[0].trim();
    return { title: t, text: t + ' — Korea Now', url: currentUrl({ spot: null, fx: null, amt: null, dir: null, tax: null, route: null, band: null, fq: null, tq: null }) };
  }

  /* ---------- bind calculator rows ---------- */
  function payloadFor(kind, box) {
    if (kind === 'fx') return fxShare();
    if (kind === 'tax') return taxShare();
    if (kind === 'route') return routeShare();
    if (kind === 'page') return pageShare(box);
    return null;
  }

  $$('[data-share]').forEach(function (box) {
    var kind = box.getAttribute('data-share');
    $$('[data-share-act]', box).forEach(function (btn) {
      var act = btn.getAttribute('data-share-act');
      var label = act === 'native' ? (kind === 'page' ? T.sharePage : T.shareResult) : T.copy;
      if (!clean(btn.textContent)) btn.textContent = label;
      if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', label);
      if (!btn.querySelector('svg')) btn.insertAdjacentHTML('afterbegin', icon(act === 'native' ? 'share' : 'copy'));
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var p = payloadFor(kind, box);
        if (!p) return;
        if (act === 'native') shareLink(p);
        else copyText(p.text + ' ' + p.url).then(function (ok) { toast(ok ? T.copiedSummary : T.copied); });
      });
    });
  });

  /* ---------- card share icons ---------- */
  var sheet = null;
  function closeSheet() {
    if (sheet && sheet.parentNode) sheet.parentNode.removeChild(sheet);
    sheet = null;
    document.removeEventListener('click', onDocClick, true);
    document.removeEventListener('keydown', onKey, true);
  }
  function onDocClick(e) { if (sheet && !sheet.contains(e.target)) closeSheet(); }
  function onKey(e) { if (e.key === 'Escape') closeSheet(); }

  function openSheet(anchor, payload) {
    closeSheet();
    sheet = document.createElement('div');
    sheet.className = 'kn-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', T.sheetTitle);
    sheet.innerHTML =
      '<button class="kn-sheet__close" type="button" aria-label="Close">×</button>' +
      '<p class="kn-sheet__t">' + T.sheetTitle + '</p>' +
      '<button type="button" data-act="native">' + icon('share') + '<span>' + T.native + '</span></button>' +
      '<button type="button" data-act="copy">' + icon('copy') + '<span>' + T.copy + '</span></button>';
    document.body.appendChild(sheet);
    if (window.innerWidth < 640) {
      sheet.classList.add('is-sheet');
    } else {
      var r = anchor.getBoundingClientRect();
      var w = sheet.offsetWidth, h = sheet.offsetHeight;
      var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
      var top = r.bottom + 8;
      if (top + h > window.innerHeight - 8) top = r.top - h - 8;
      top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
      sheet.style.left = left + 'px';
      sheet.style.top = top + 'px';
    }
    sheet.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('kn-sheet__close')) return closeSheet();
      var act = b.getAttribute('data-act');
      if (act === 'native') shareLink(payload);
      else copyText(payload.text + ' ' + payload.url).then(function (ok) { toast(ok ? T.copiedSummary : T.copied); });
      closeSheet();
    });
    setTimeout(function () {
      document.addEventListener('click', onDocClick, true);
      document.addEventListener('keydown', onKey, true);
    }, 0);
  }

  function cardId(card) {
    var el = card ? card.querySelector('[data-open-map]') : null;
    if (!el) return '';
    return el.getAttribute('data-open-map') || '';
  }

  function cardPayload(card) {
    var titleEl = card.querySelector('.card__title');
    var addrEl = card.querySelector('.addr__txt');
    var title = titleEl ? clean(titleEl.textContent) : '';
    var addr = addrEl ? clean(addrEl.textContent) : '';
    var id = cardId(card);
    var url = currentUrl({ spot: id, fx: null, amt: null, dir: null, tax: null, route: null, band: null, fq: null, tq: null });
    var text = title + (addr ? ' · ' + addr : '') + ' — Korea Now';
    return { title: title + ' — Korea Now', text: text, url: url };
  }

  function addCardButtons() {
    $$('.card').forEach(function (card) {
      var addr = card.querySelector('.addr');
      if (!addr || addr.querySelector('.addr__btn--share')) return;
      var id = cardId(card);
      if (!id) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'addr__btn addr__btn--share';
      b.setAttribute('aria-label', T.sharePlace);
      b.setAttribute('title', T.sharePlace);
      b.innerHTML = icon('share');
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openSheet(b, cardPayload(card));
      });
      addr.appendChild(b);
    });
  }

  /* ---------- share button inside the reel modal ---------- */
  var lastSpot = '';
  function addModalButton() {
    var modal = $('#reelModal');
    if (!modal) return;
    var actions = modal.querySelector('.rm__actions');
    if (!actions || $('#rmShare')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-soft';
    b.id = 'rmShare';
    b.textContent = T.share;
    actions.appendChild(b);
    document.addEventListener('click', function (e) {
      var opener = e.target.closest ? e.target.closest('[data-modal]') : null;
      if (!opener) return;
      var card = opener.closest('.card');
      lastSpot = cardId(card);
    }, true);
    b.addEventListener('click', function () {
      var title = $('#rmTitle') ? clean($('#rmTitle').textContent) : '';
      var hit = lastSpot ? document.querySelector('[data-open-map="' + lastSpot + '"]') : null;
      var card = hit ? hit.closest('.card') : null;
      var p = card ? cardPayload(card) : null;
      if (!p) p = { title: title + ' — Korea Now', text: title + ' — Korea Now', url: currentUrl({ spot: lastSpot || null }) };
      shareLink(p);
    });
  }

  /* ---------- deep-link restore ---------- */
  function waitFor(fn, tries, gap) {
    tries = tries || 40;
    gap = gap || 100;
    if (fn()) return;
    if (tries <= 0) return;
    setTimeout(function () { waitFor(fn, tries - 1, gap); }, gap);
  }

  function restoreFx(q) {
    var code = (q.get('fx') || '').toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) return false;
    var dir = q.get('dir') === 'out' ? 'out' : 'in';
    var amt = q.get('amt');
    var seg = document.querySelector('.kn-seg button[data-dir="' + dir + '"]');
    if (seg) seg.click();
    var sel = $('#fxCurrency');
    if (!sel) return false;
    sel.value = code;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    if (amt) {
      var input = $('#fxAmount');
      if (input) {
        input.value = amt;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    scrollTo($('#fx'));
    toast(T.restored);
    return true;
  }

  function restoreTax(q) {
    var amt = q.get('tax');
    if (!amt) return false;
    var input = $('#taxAmount');
    if (!input) return false;
    input.value = String(amt).replace(/[^0-9]/g, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    var box = input.closest('.tool') || input.closest('.calc-out') || input;
    scrollTo(box);
    toast(T.restored);
    return true;
  }

  function pickFirstResult(side) {
    var list = $('#' + side + 'Results');
    if (!list) return false;
    var b = list.querySelector('li button');
    if (!b) return false;
    b.click();
    return true;
  }

  function restoreRoute(q) {
    var fromSel = $('#fromSel'), toSel = $('#toSel');
    if (!fromSel || !toSel) return false;
    var band = q.get('band');
    if (band) {
      var bb = document.querySelector('.rt-seg button[data-band="' + band + '"]');
      if (bb) bb.click();
    }
    var route = q.get('route');
    if (route && route.indexOf(',') > 0) {
      var parts = route.split(',');
      var hasFrom = false, hasTo = false;
      for (var i = 0; i < fromSel.options.length; i++) if (fromSel.options[i].value === parts[0]) hasFrom = true;
      for (var j = 0; j < toSel.options.length; j++) if (toSel.options[j].value === parts[1]) hasTo = true;
      if (hasFrom) { fromSel.value = parts[0]; fromSel.dispatchEvent(new Event('change', { bubbles: true })); }
      if (hasTo) { toSel.value = parts[1]; toSel.dispatchEvent(new Event('change', { bubbles: true })); }
      scrollTo($('#route'));
      toast(T.restored);
      return true;
    }
    var fq = q.get('fq'), tq = q.get('tq');
    if (!fq || !tq) return false;
    var fi = $('#fromQuery'), ti = $('#toQuery');
    if (!fi || !ti) return false;
    fi.value = fq; ti.value = tq;
    $('#fromFind').click();
    $('#toFind').click();
    waitFor(function () { return pickFirstResult('from') && pickFirstResult('to'); }, 60, 250);
    setTimeout(function () { scrollTo($('#route')); }, 800);
    toast(T.restored);
    return true;
  }

  function findCard(id) {
    var hit = document.querySelector('[data-open-map="' + id + '"]');
    return hit ? hit.closest('.card') : null;
  }

  function showMoreUntil(id) {
    var card = findCard(id);
    if (!card) return null;
    var more = $('#feedMore') || $('#feedMoreWrap button');
    var guard = 0;
    while (card.hidden && more && guard < 8) { more.click(); guard++; }
    return card;
  }

  function restoreSpot(id) {
    if (!id) return false;
    var card = showMoreUntil(id);
    if (!card) return false;
    // clear filters if the card is filtered out
    if (card.hidden) {
      var allCat = document.querySelector('.filter[data-cat="all"]');
      var allArea = document.querySelector('.filter[data-area="all"]');
      if (allCat) allCat.click();
      if (allArea) allArea.click();
      card = showMoreUntil(id) || card;
    }
    setTimeout(function () {
      card.hidden = false;
      card.classList.add('is-shared');
      scrollTo(card);
      var play = card.querySelector('[data-modal]');
      if (play) setTimeout(function () { play.click(); }, 420);
      toast(T.restored);
    }, 220);
    return true;
  }

  function restore() {
    var q = new URLSearchParams(location.search);
    try {
      if (q.has('fx')) { if (restoreFx(q)) return; }
      if (q.has('tax')) { if (restoreTax(q)) return; }
      if (q.has('route') || q.has('fq')) { if (restoreRoute(q)) return; }
      if (q.has('spot')) { if (restoreSpot(q.get('spot'))) return; }
    } catch (e) { /* a broken link must never break the page */ }
  }

  function init() {
    addCardButtons();
    addModalButton();
    restore();
  }

  if (document.readyState === 'complete') setTimeout(init, 120);
  else window.addEventListener('load', function () { setTimeout(init, 120); });
})();
