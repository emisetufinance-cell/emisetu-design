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

  /* EMI calculator */
  document.querySelectorAll('[data-calc]').forEach(function (c) {
    var g = function (k) { return c.querySelector('[data-in="' + k + '"]'); };
    var o = function (k, v) { var e = c.querySelector('[data-out="' + k + '"]'); if (e) e.textContent = v; };
    function run() {
      var p = +g('p').value, rate = +g('r').value, n = +g('n').value;
      var emi = emiFor(p, rate, n), tp = emi * n, ti = tp - p;
      o('p', inr(p)); o('r', rate + '%'); o('n', n + ' months');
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
      var t = document.querySelector('[data-sched]');
      if (t) {
        var r = rate / 1200, bal = p, rows = '', y = 0, prin = 0, intr = 0;
        for (var m = 1; m <= n; m++) {
          var it = bal * r, pr = emi - it; bal -= pr; prin += pr; intr += it;
          if (m % 12 === 0 || m === n) {
            y++;
            rows += '<tr class="border-t border-slate-100"><th scope="row" class="py-3 pl-6 text-left font-medium text-navy-900">Year ' + y + '</th>' +
              '<td class="py-3">' + inr(prin) + '</td><td class="py-3">' + inr(intr) + '</td>' +
              '<td class="py-3 pr-6 text-slate-600">' + inr(Math.max(bal, 0)) + '</td></tr>';
            prin = intr = 0;
          }
        }
        t.innerHTML = rows;
      }
    }
    c.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', run); });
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

  /* Enquiry forms: this design preview has no server yet, so check the fields and say so. */
  document.querySelectorAll('form[data-enquiry]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('[data-form-msg]');
      if (!f.checkValidity()) { f.reportValidity(); return; }
      if (msg) { msg.hidden = false; msg.textContent = 'Thank you. This is a design preview, so your details were not sent anywhere. The live site will send them to the EMISetu team.'; msg.focus(); }
    });
  });
})();
