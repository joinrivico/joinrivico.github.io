/* Runs the form: one short page of questions at a time, then sends everything at the end.
   Answers stay in this browser tab until then, so a refresh doesn't lose them. */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/* Curly apostrophes on screen. The answers themselves keep the plain ones. */
const curly = t => t.replace(/([A-Za-z])'([a-z])/g, '$1’$2');
const v$ = $('#v'), KEY = 'rivico-interest', MAX = 2000;
/* On your own computer nothing is sent, and the last page says so. */
const TEST = ['localhost', '127.0.0.1', ''].includes(location.hostname);
const newId = () => window.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 12);

const blank = () => ({ side: null, a: {}, id: newId(), lock: false });
let S = blank(), step = 0, sending = false;
try { S = { ...S, ...JSON.parse(sessionStorage.getItem(KEY)) }; } catch {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const NEXT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const BACK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
/* The two people from the logo, one for each side. */
const PERSON = {
  business: '<svg class="fig" viewBox="49 0 76 110" aria-hidden="true"><path d="M62 100V44M91 44L111 93"/><circle cx="62" cy="13" r="12"/></svg>',
  student: '<svg class="fig" viewBox="103 0 76 110" aria-hidden="true"><path d="M166 100V44M137 44L117 93"/><circle cx="166" cy="13" r="12"/></svg>',
};

const shown = s => s.q.filter(q => !q.when || q.when(S.a));

function field(q) {
  const val = S.a[q.id], opt = q.optional ? ' <span class="opt">Optional</span>' : '', err = `<span class="err" id="${q.id}-e"></span>`;
  const hint = q.hint ? `<span class="hint" id="${q.id}-h">${q.hint}</span>` : '', by = `aria-describedby="${q.hint ? q.id + '-h ' : ''}${q.id}-e"`;
  if (q.type === 'check') return `<div class="check" data-q="${q.id}"><input type="checkbox" id="${q.id}" ${by} ${val ? 'checked' : ''}><label for="${q.id}">${q.label}</label>${err}</div>`;
  if (q.type === 'one' || q.type === 'many') {
    const on = o => q.type === 'one' ? val === o : (val || []).includes(o);
    return `<fieldset data-q="${q.id}" ${by}><legend>${q.label}${opt}</legend>${hint}<div class="tiles ${q.opts.some(o => o.length > 22) ? '' : q.opts.some(o => o.length > 16) ? 'two' : q.opts.length === 3 ? 'three' : 'two short'}">${q.opts.map((o, n) => `<label class="tile"><input type="${q.type === 'one' ? 'radio' : 'checkbox'}" name="${q.id}" value="${esc(o)}" id="${q.id}-${n}" ${on(o) ? 'checked' : ''}><span>${o}</span></label>`).join('')}</div>${err}</fieldset>`;
  }
  const attrs = `id="${q.id}" maxlength="${q.type === 'area' ? MAX : 200}" ${q.attrs || ''} ${by} ${q.optional ? '' : 'aria-required="true"'}`;
  return `<div class="field ${q.half ? 'half' : ''}" data-q="${q.id}"><label for="${q.id}">${q.label}${opt}</label>${hint}${q.type === 'area' ? `<textarea ${attrs}>${esc(val)}</textarea>` : `<input ${attrs} value="${esc(val)}">`}${err}</div>`;
}

function show(html, focus) {
  v$.innerHTML = curly(html);
  if (focus) { scrollTo({ top: 0, behavior: 'instant' }); $('h1', v$)?.focus({ preventScroll: true }); }
}

function draw(focus) {
  document.body.dataset.side = S.side && step ? S.side : 'none';
  if (S.lock) { const s = STOPS.find(x => x.lock); return show(`<div class="step"><h1 tabindex="-1">${s.h}</h1><p class="lede">${s.p}</p></div>`, focus); }
  if (!step || !S.side) {
    step = 0;
    return show(`<div class="start"><h1 tabindex="-1">Small businesses and students, working together</h1><p class="lede">RIVICO matches small businesses that want a hand with students who want to try consulting. Tell us a bit about yourself and we'll be in touch. It takes about three minutes.</p>
      <h2 id="who">Which one are you?</h2><div class="pick" role="group" aria-labelledby="who">
      <button type="button" class="b" data-side="business">${PERSON.business}<span><b>I run a small business</b>I'd like some help with it</span>${NEXT}</button>
      <button type="button" class="s" data-side="student">${PERSON.student}<span><b>I'm a student</b>I'd like to try consulting</span>${NEXT}</button></div></div>`, focus);
  }
  const list = FORM[S.side], s = list[step - 1], last = step === list.length;
  show(`<form class="step" novalidate><div class="prog" aria-hidden="true">${list.map((_, n) => `<i class="${n < step ? 'on' : ''}"></i>`).join('')}</div><p class="count">Step ${step} of ${list.length}</p>
    <h1 tabindex="-1">${s.h}</h1>${s.p ? `<p class="lede">${s.p}</p>` : ''}<div class="qs">${shown(s).map(field).join('')}</div>
    ${last ? `<p class="bees" aria-hidden="true"><label>Leave this empty <input id="leave_empty" tabindex="-1" autocomplete="off"></label></p>
    <details><summary>What happens to your answers</summary><p>They go into a private Google spreadsheet run by RIVICO. We use them to find you a match and get in touch. We don't sell or post them, and we ask before we share your phone number or email. To have them deleted, reply to any message from us.</p></details><div id="fail" role="alert"></div>` : ''}
    <div class="acts"><button type="button" class="btn line" data-back>${BACK}Back</button><button class="btn main">${last ? 'Send my answers' : 'Next' + NEXT}</button></div></form>`, focus);
}

/* Copies what's on the page into S.a. */
function read() {
  if (!step || !S.side) return;
  for (const q of FORM[S.side][step - 1].q) {
    const box = $(`[data-q="${q.id}"]`, v$); if (!box) continue;
    if (q.type === 'one') S.a[q.id] = $('input:checked', box)?.value || '';
    else if (q.type === 'many') S.a[q.id] = [...box.querySelectorAll('input:checked')].map(x => x.value);
    else if (q.type === 'check') S.a[q.id] = $('input', box).checked;
    else S.a[q.id] = $('input,textarea', box).value.trim();
  }
  save();
}

const problem = q => {
  const x = S.a[q.id], empty = Array.isArray(x) ? !x.length : !x;
  if (empty) return q.optional ? '' : q.err || (q.type === 'many' ? 'Pick at least one.' : 'Pick one.');
  return q.test && !q.test[0](x, S.a) ? q.test[1] : '';
};
function mark(q, text) {
  const box = $(`[data-q="${q.id}"]`, v$); if (!box) return;
  $('.err', box).textContent = curly(text); box.classList.toggle('bad', !!text);
  box.querySelectorAll('input,textarea').forEach(el => text ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
}

const go = n => { step = n; history.pushState({ step }, ''); draw(true); };

function done(first) {
  const side = S.side;
  S = blank(); try { sessionStorage.removeItem(KEY); } catch {}
  history.replaceState({ step: 0 }, '');
  document.body.dataset.side = side; step = 0;
  const body = side === 'business' ? "We'll read what you wrote and look for a student who fits. You don't need to get anything ready." : "We'll read what you wrote and look for a business that fits.";
  show(`<div class="step end">${TEST ? '<p class="test">Test mode: nothing was sent. This only sends from the real site.</p>' : ''}<svg class="symbol" viewBox="49 0 130 111" fill="none" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M62 100V46M92 46L111 92" stroke="var(--logo-main)"/><path d="M166 100V46M136 46L117 92" stroke="var(--logo-accent)"/><circle cx="62" cy="14" r="12" fill="var(--logo-main)"/><circle cx="166" cy="14" r="12" fill="var(--logo-accent)"/></svg><h1 tabindex="-1">Thanks, ${esc(first)}. We got it.</h1><p class="lede">${body} We match people by hand, so it can take a little while.</p><p><button type="button" class="btn line" data-again>Fill it out for someone else</button></p></div>`, true);
}

async function send(form) {
  if (sending) return;
  const b = $('.main', form), fail = $('#fail', form), text = b.innerHTML, answers = {};
  for (const s of FORM[S.side]) for (const q of shown(s)) { const x = S.a[q.id]; answers[q.id] = Array.isArray(x) ? x.join(', ') : x === true ? 'Yes' : x || ''; }
  sending = true; b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Sending'; fail.innerHTML = '';
  form.setAttribute('aria-busy', 'true');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 60000);
  try {
    if (!TEST) {
      if (!SHEET_URL) throw new Error('No sheet address in config.js');
      /* Plain text keeps the browser from asking the script a question it can't answer (a CORS preflight). */
      const r = await fetch(SHEET_URL, { method: 'POST', body: JSON.stringify({ id: S.id, side: S.side, answers, leave_empty: $('#leave_empty').value }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: stop.signal });
      const out = await r.json();
      if (!out.ok) throw new Error(out.error || 'Not saved');
    }
    done(S.a.first_name);
  } catch (e) {
    console.error(e);
    fail.innerHTML = '<p class="fail">That didn’t send. Your answers are still here. Check your internet and try again.</p>';
    b.disabled = false; b.innerHTML = text; form.removeAttribute('aria-busy');
  } finally { clearTimeout(timer); sending = false; }
}

v$.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || sending) return;
  if (b.dataset.side) { if (S.side !== b.dataset.side) S = { ...S, side: b.dataset.side, a: {} }; save(); go(1); }
  else if ('back' in b.dataset) { read(); history.back(); }
  else if ('again' in b.dataset) draw(true);
});
v$.addEventListener('submit', e => {
  e.preventDefault(); if (sending) return;
  read();
  const s = FORM[S.side][step - 1], end = STOPS.find(x => x.when(S.side, S.a));
  if (end) {
    S = { ...blank(), lock: !!end.lock }; save(); step = 0; history.replaceState({ step: 0 }, '');
    return show(`<div class="step"><h1 tabindex="-1">${end.h}</h1><p class="lede">${end.p}</p></div>`, true);
  }
  let first = null;
  for (const q of shown(s)) { const p = problem(q); mark(q, p); if (p) first ??= q; }
  if (first) return $(`[data-q="${first.id}"] :is(input,textarea)`, v$).focus();
  step < FORM[S.side].length ? go(step + 1) : send(e.target);
});
/* Save as they go, and clear a warning once it's fixed. */
v$.addEventListener('input', e => {
  const box = e.target.closest('[data-q]'); if (!box) return;
  read();
  const q = FORM[S.side][step - 1].q.find(x => x.id === box.dataset.q);
  if (box.classList.contains('bad') && !problem(q)) mark(q, '');
});
addEventListener('popstate', e => {
  if (sending) return history.pushState({ step }, '');
  read(); step = e.state?.step || 0; draw(true);
});

step = history.state?.step || 0;
if (!S.side || step > FORM[S.side].length) step = 0;
history.replaceState({ step }, '');
draw();
