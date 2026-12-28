/* EMISetu site scripts: EMI calculator, consolidation tool, mobile menu, enquiry forms. */
(function () {
  'use strict';
  var inr = function (x) { return '\u20B9' + Math.round(x).toLocaleString('en-IN'); };
  var num = function (v) { var n = parseFloat(String(v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };

  /* Standard reducing-balance EMI. r = monthly rate as a fraction, n = months. */
  function emiFor(p, annualRate, n) {
    var r = annualRate / 1200;
    if (!p || !n) return 0;
    if (r === 0) return p / n;
    var k = Math.pow(1 + r, n);
    return p * r * k / (k - 1);
  }

  /* Mobile menu */
  var btn = document.querySelector('[data-menu-btn]'), menu = document.getElementById('mobile-menu');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      btn.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
      menu.hidden = open;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Open menu'); btn.focus(); }
    });
  }

  /* EMI calculator: sliders and number boxes stay in step */
  document.querySelectorAll('[data-calc]').forEach(function (c) {
    var g = function (k) { return c.querySelector('[data-in="' + k + '"]'); };
    var box = function (k) { return c.querySelector('[data-box="' + k + '"]'); };
    var o = function (k, v) { var e = c.querySelector('[data-out="' + k + '"]'); if (e) e.textContent = v; };
    var fmt = { p: function (v) { return Math.round(v).toLocaleString('en-IN'); }, r: function (v) { return String(+(+v).toFixed(2)); }, n: function (v) { return String(Math.round(v)); } };
    function clampTo(k, v) { var i = g(k); return Math.min(+i.max, Math.max(+i.min, v)); }
    function run(skipBox) {
      var p = +g('p').value, rate = +g('r').value, n = +g('n').value;
      ['p', 'r', 'n'].forEach(function (k) { var b = box(k); if (b && b !== skipBox) b.value = fmt[k](g(k).value); });
      var emi = emiFor(p, rate, n), tp = emi * n, ti = tp - p;
      o('emi', inr(emi)); o('pp', inr(p)); o('ti', inr(ti)); o('tp', inr(tp));
      g('p').setAttribute('aria-valuetext', inr(p));
      g('r').setAttribute('aria-valuetext', rate + ' percent a year');
      g('n').setAttribute('aria-valuetext', n + ' months');
      var d = c.querySelector('[data-donut]');
      if (d) d.style.background = 'conic-gradient(#34D3A6 0 ' + (p / tp * 100) + '%,#F0C35E 0)';
      c.querySelectorAll('input[type=range]').forEach(function (i) {
        var pc = (i.value - i.min) / (i.max - i.min) * 100;
        i.style.background = 'linear-gradient(90deg,#17B88C ' + pc + '%,#E2E8F0 ' + pc + '%)';
      });
      var ap = c.querySelector('[data-apply]');
      if (ap) ap.href = 'contact.html?amount=' + Math.round(p) + '&tenure=' + n + '&rate=' + rate;
      var t = document.querySelector('[data-sched]');
      if (t) {
        var r = rate / 1200, bal = p, rows = '', y = 0, prin = 0, intr = 0;
        for (var m = 1; m <= n; m++) {
          var it = bal * r, pr = emi - it; bal -= pr; prin += pr; intr += it;
          if (m % 12 === 0 || m === n) {
            y++;
            rows += '<tr class="border-t border-slate-100"><th scope="row" class="py-3 pl-4 text-left font-medium text-navy-900 sm:pl-6">Year ' + y + '</th>' +
              '<td class="py-3 pr-2">' + inr(prin) + '</td><td class="py-3 pr-2">' + inr(intr) + '</td>' +
              '<td class="py-3 pr-4 text-slate-600 sm:pr-6">' + inr(Math.max(bal, 0)) + '</td></tr>';
            prin = intr = 0;
          }
        }
        t.innerHTML = rows;
      }
    }
    c.querySelectorAll('input[type=range]').forEach(function (i) { i.addEventListener('input', function () { run(); }); });
    ['p', 'r', 'n'].forEach(function (k) {
      var b = box(k); if (!b) return;
      b.addEventListener('input', function () {
        var v = num(b.value); if (!v) return;
        if (v >= +g(k).min && v <= +g(k).max) { g(k).value = v; run(b); }
      });
      b.addEventListener('change', function () { var v = num(b.value) || +g(k).min; g(k).value = clampTo(k, v); run(); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); b.dispatchEvent(new Event('change')); } });
    });
    run();
  });

  /* Consolidation savings tool */
  var cons = document.querySelector('[data-consol]');
  if (cons) {
    var list = cons.querySelector('[data-rows]'), tpl = cons.querySelector('template');
    var RATE = 14, TENURE = 36;
    function renumber() {
      list.querySelectorAll('[data-row]').forEach(function (row, i) {
        row.querySelectorAll('[data-lbl]').forEach(function (l) { l.textContent = l.getAttribute('data-lbl') + ', loan ' + (i + 1); });
        var rm = row.querySelector('[data-remove]'); if (rm) rm.setAttribute('aria-label', 'Remove loan ' + (i + 1));
      });
    }
    function calc() {
      var bal = 0, now = 0, count = 0;
      list.querySelectorAll('[data-row]').forEach(function (row) {
        var b = num(row.querySelector('[data-bal]').value), e = num(row.querySelector('[data-emi]').value);
        if (b > 0 || e > 0) count++;
        bal += b; now += e;
      });
      var one = emiFor(bal, RATE, TENURE), free = now - one;
      var set = function (k, v) { var el = cons.querySelector('[data-c="' + k + '"]'); if (el) el.textContent = v; };
      set('now', inr(now)); set('count', count + (count === 1 ? ' EMI' : ' EMIs') + ', ' + count + (count === 1 ? ' date' : ' dates'));
      set('one', inr(one)); set('total', inr(bal));
      set('free', free > 0 ? inr(free) : inr(0));
      set('freeLabel', free > 0 ? 'You could free up every month' : 'One EMI would not lower your monthly outgo at this rate and tenure');
      var offer = cons.querySelector('[data-offer]');
      if (offer) offer.href = 'contact.html?loan=EMI+consolidation+loan&amount=' + Math.round(bal) + '&emis=' + Math.round(now);
    }
    cons.addEventListener('input', calc);
    cons.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-remove]');
      if (rm) { if (list.querySelectorAll('[data-row]').length > 1) { rm.closest('[data-row]').remove(); renumber(); calc(); } return; }
      if (e.target.closest('[data-add]') && tpl) {
        list.appendChild(tpl.content.cloneNode(true)); renumber(); calc();
        var rows = list.querySelectorAll('[data-row]'); rows[rows.length - 1].querySelector('input').focus();
      }
    });
    renumber(); calc();
  }

  /* Loan tabs on the loans page: show one loan at a time; without script every loan shows */
  var tabs = document.querySelectorAll('[data-tab]'), panels = document.querySelectorAll('[data-panel]');
  function showLoan(id, scroll) {
    var ok = false;
    panels.forEach(function (p) { if (p.id === id) ok = true; });
    if (!ok) id = panels[0].id;
    panels.forEach(function (p) { p.classList.toggle('hidden', p.id !== id); });
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('href') === '#' + id)); });
    if (scroll) document.getElementById(id).scrollIntoView({ block: 'start' });
  }
  if (tabs.length && panels.length) {
    tabs.forEach(function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault(); var id = t.getAttribute('href').slice(1);
        history.replaceState(null, '', '#' + id); showLoan(id, true);
      });
    });
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      if (a.hasAttribute('data-tab')) return;
      var id = a.getAttribute('href').slice(1);
      panels.forEach(function (p) {
        if (p.id === id) a.addEventListener('click', function (e) { e.preventDefault(); history.replaceState(null, '', '#' + id); showLoan(id, true); });
      });
    });
    var start = location.hash.slice(1);
    showLoan(start, !!start);
    window.addEventListener('hashchange', function () { showLoan(location.hash.slice(1), true); });
  }

  /* Enquiry forms: plain error messages beside each field */
  var MSG = {
    name: 'Enter your full name.',
    mobile: 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.',
    city: 'Enter your city.',
    loan: 'Choose the loan you are interested in.',
    email: 'Enter a valid email address, or leave this empty.',
    consent: 'Tick this box so we can contact you about your enquiry.'
  };
  function errorFor(f) {
    var id = f.id || (f.id = 'f' + Math.random().toString(36).slice(2, 8));
    var e = document.getElementById(id + '-err');
    if (!e) {
      e = document.createElement('p'); e.id = id + '-err'; e.className = 'field-error'; e.hidden = true;
      var host = f.type === 'checkbox' ? f.closest('label') : (f.parentElement.classList.contains('flex') ? f.parentElement : f);
      host.insertAdjacentElement('afterend', e);
      f.setAttribute('aria-describedby', ((f.getAttribute('aria-describedby') || '') + ' ' + e.id).trim());
    }
    return e;
  }
  function check(f) {
    var e = errorFor(f), bad = !f.checkValidity();
    f.setAttribute('aria-invalid', String(bad));
    e.hidden = !bad; e.textContent = bad ? (MSG[f.name] || 'Please fill in this field.') : '';
    return !bad;
  }
  function checkAll(scope) {
    var first = null;
    scope.querySelectorAll('input, select, textarea').forEach(function (f) {
      if (f.closest('.hidden') || f.type === 'radio' || f.type === 'hidden') return;
      if (!check(f) && !first) first = f;
    });
    if (first) first.focus();
    return !first;
  }
  document.querySelectorAll('form[data-enquiry]').forEach(function (form) {
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
    form.addEventListener('change', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
    var steps = form.querySelectorAll('[data-step]'), stepper = document.querySelectorAll('[data-stepper] [data-s]');
    function go(n) {
      steps.forEach(function (s) { s.classList.toggle('hidden', +s.getAttribute('data-step') !== n); });
      stepper.forEach(function (s) { var k = +s.getAttribute('data-s'); s.setAttribute('data-state', k < n ? 'done' : (k === n ? 'now' : 'next')); if (k === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
      var head = form.querySelector('[data-step="' + n + '"] [data-step-title]'); if (head) head.focus();
    }
    if (steps.length) go(1);
    form.querySelectorAll('[data-next]').forEach(function (b) { b.addEventListener('click', function () { if (checkAll(form.querySelector('[data-step="1"]'))) go(2); }); });
    form.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { go(1); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!checkAll(form)) return;
      var msg = form.querySelector('[data-form-msg]');
      if (steps.length) go(3);
      if (msg) { msg.hidden = false; msg.focus(); }
    });
  });

  /* Contact page: fill in what the visitor chose on the calculator or loans page */
  var q = new URLSearchParams(location.search), qf = document.getElementById('q-loan');
  if (qf) {
    var filled = false;
    if (q.get('loan')) { Array.prototype.forEach.call(qf.options, function (op) { if (op.text === q.get('loan')) { qf.value = op.value || op.text; filled = true; } }); }
    var amt = document.getElementById('q-amount'), em = document.getElementById('q-emis'), notes = document.getElementById('q-notes');
    if (q.get('amount') && amt) { amt.value = Number(q.get('amount')).toLocaleString('en-IN'); filled = true; }
    if (q.get('emis') && em) { em.value = Number(q.get('emis')).toLocaleString('en-IN'); filled = true; }
    if (q.get('tenure') && notes && !notes.value) { notes.value = 'From the EMI calculator: ' + q.get('tenure') + ' months' + (q.get('rate') ? ' at ' + q.get('rate') + '% a year' : '') + '.'; }
    var note = document.querySelector('[data-prefill-note]');
    if (filled && note) note.hidden = false;
  }
})();
