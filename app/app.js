// Everyday Budget -- rendering and interaction.
// Hash routes: #/ (dashboard), #/planner, #/expenses, #/goals, #/guide.
// State lives in memory: the planner's figures, the expense list and the
// goal inputs all start from the samples in data.js and every control
// updates its results as it is used. No network, no storage.
import {
  CATEGORIES, catOf, SAMPLE, SAMPLE_EXPENSES, PLANNER_DEFAULTS, GUIDELINES, REFERENCE, REFERENCE_NOTE,
} from './data.js';

const app = document.getElementById('app');
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
const sum = (obj) => Object.values(obj).reduce((s, v) => s + v, 0);

const state = {
  planner: { ...PLANNER_DEFAULTS },
  expenses: SAMPLE_EXPENSES.map((e) => ({ ...e })),
  expenseFilter: 'all',
  goal: { target: 12000, saved: 1500, monthly: 350, rate: 4 },
};

/* ---------------- SVG helpers ---------------- */
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}
function text(parent, x, y, str, attrs = {}) {
  const t = el('text', { x, y, 'font-size': 11, fill: '#5d6a61', ...attrs }, parent);
  t.textContent = str;
  return t;
}
function barChart(items, { w = 640, h = 250 } = {}) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, class: 'chart', role: 'img' });
  const padL = 8, padR = 8, padT = 20, padB = 30;
  const max = Math.max(...items.map((d) => d.value), 1) * 1.1;
  const slot = (w - padL - padR) / items.length;
  items.forEach((d, i) => {
    const bw = Math.min(58, slot * 0.6);
    const x = padL + slot * i + (slot - bw) / 2;
    const bh = ((h - padT - padB) * d.value) / max;
    el('rect', { x, y: h - padB - bh, width: bw, height: bh, rx: 4, fill: d.color }, svg);
    text(svg, x + bw / 2, h - padB - bh - 6, money(d.value), { 'text-anchor': 'middle', 'font-weight': 700, fill: '#1d2620', 'font-size': 10.5 });
    const label = text(svg, x + bw / 2, h - padB + 14, d.short, { 'text-anchor': 'middle', 'font-size': 10 });
    label.setAttribute('transform', `rotate(0 ${x + bw / 2} ${h - padB + 14})`);
  });
  return svg;
}
function lineChart(points, { w = 640, h = 240, color = '#2e7d5b' } = {}) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, class: 'chart', role: 'img' });
  const padL = 56, padR = 12, padT = 12, padB = 26;
  const xMax = Math.max(...points.map((p) => p.x), 1);
  const yMax = Math.max(...points.map((p) => p.y), 1) * 1.05;
  const X = (v) => padL + (v / xMax) * (w - padL - padR);
  const Y = (v) => padT + (1 - v / yMax) * (h - padT - padB);
  for (let i = 0; i <= 4; i++) {
    const v = (yMax * i) / 4;
    el('line', { x1: padL, x2: w - padR, y1: Y(v), y2: Y(v), stroke: '#e3eae3' }, svg);
    text(svg, padL - 7, Y(v) + 4, '$' + Math.round(v / 1000) + 'k', { 'text-anchor': 'end' });
  }
  for (let yr = 0; yr <= xMax; yr += Math.max(1, Math.round(xMax / 6))) {
    text(svg, X(yr), h - 8, yr + 'y', { 'text-anchor': 'middle' });
  }
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  el('path', { d: path, fill: 'none', stroke: color, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, svg);
  return svg;
}

/* ---------------- shared fragments ---------------- */
function panel(title, sub, ...children) {
  const s = document.createElement('section');
  s.className = 'panel';
  const h = document.createElement('h3');
  h.textContent = title;
  s.appendChild(h);
  if (sub) {
    const p = document.createElement('p');
    p.className = 'panel-sub';
    p.textContent = sub;
    s.appendChild(p);
  }
  for (const c of children) s.appendChild(c);
  return s;
}
function hero(titleHtml, lede) {
  const d = document.createElement('div');
  d.className = 'hero';
  const h = document.createElement('h1');
  h.innerHTML = titleHtml;
  const p = document.createElement('p');
  p.textContent = lede;
  d.append(h, p);
  return d;
}
function statCards(cards) {
  const wrap = document.createElement('div');
  wrap.className = 'cards';
  for (const c of cards) {
    const d = document.createElement('div');
    d.className = 'stat-card';
    d.innerHTML = '<div class="label"></div><div class="value"></div><div class="sub"></div><div class="note"></div>';
    d.querySelector('.label').textContent = c.label;
    d.querySelector('.value').textContent = c.value;
    d.querySelector('.sub').textContent = c.sub;
    const note = d.querySelector('.note');
    note.textContent = c.note;
    if (c.bad) note.classList.add('bad');
    wrap.appendChild(d);
  }
  return wrap;
}

/* ---------------- dashboard ---------------- */
function viewHome() {
  const frag = document.createDocumentFragment();
  frag.appendChild(hero(
    'One month of money, <span class="accent">under control</span>',
    `The sample household's ${SAMPLE.monthLabel}: what came in, what went out, and what is left to save. Open the planner to run your own numbers, the tracker to log spending, and the goals page to see what steady saving builds.`,
  ));
  const spent = sum(SAMPLE.spent);
  const left = SAMPLE.income - spent;
  frag.appendChild(statCards([
    { label: 'Take-home income', value: money(SAMPLE.income), sub: SAMPLE.monthLabel, note: 'Two incomes combined' },
    { label: 'Spent', value: money(spent), sub: 'Across 8 categories', note: `${Math.round((spent / SAMPLE.income) * 100)}% of income` },
    { label: 'Left to save', value: money(left), sub: 'Income minus spending', note: left >= 0 ? 'On track this month' : 'Over budget this month', bad: left < 0 },
    { label: 'Savings rate', value: Math.round((left / SAMPLE.income) * 100) + '%', sub: 'Share of take-home kept', note: 'Guideline: 20% or more' },
  ]));

  const rows = document.createElement('div');
  rows.className = 'budget-rows';
  const maxScale = Math.max(...CATEGORIES.map((c) => Math.max(SAMPLE.plan[c.key], SAMPLE.spent[c.key]))) * 1.05;
  for (const c of CATEGORIES) {
    const plan = SAMPLE.plan[c.key];
    const actual = SAMPLE.spent[c.key];
    const row = document.createElement('div');
    row.className = 'budget-row';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = c.label;
    const track = document.createElement('div');
    track.className = 'track';
    const fill = document.createElement('div');
    fill.className = 'fill';
    fill.style.width = (actual / maxScale) * 100 + '%';
    fill.style.background = actual > plan ? '#b03a2e' : c.color;
    const mark = document.createElement('div');
    mark.className = 'plan-mark';
    mark.style.left = (plan / maxScale) * 100 + '%';
    mark.title = 'Planned: ' + money(plan);
    track.append(fill, mark);
    const nums = document.createElement('span');
    nums.className = 'nums';
    nums.innerHTML = `<b>${money(actual)}</b> of ${money(plan)}`;
    if (actual > plan) {
      const over = document.createElement('span');
      over.className = 'over';
      over.textContent = ` +${money(actual - plan)}`;
      nums.appendChild(over);
    }
    row.append(name, track, nums);
    rows.appendChild(row);
  }
  frag.appendChild(panel(
    'Budget vs actual by category',
    'The bar is what was spent; the black tick is the plan. Three categories ran over — food, utilities and fun — and three came in under.',
    rows,
  ));

  const chart = barChart(CATEGORIES.map((c) => ({ short: c.label.split(' ')[0], value: SAMPLE.spent[c.key], color: c.color })));
  frag.appendChild(panel('Where the money went', `${SAMPLE.monthLabel} spending by category.`, chart));

  const links = document.createElement('div');
  links.className = 'link-cards';
  for (const [href, title, desc] of [
    ['#/planner', 'Budget planner', 'Enter your income and spending; get totals, a savings rate and guideline checks.'],
    ['#/expenses', 'Expense tracker', 'The month\'s entries, by category — add and remove your own.'],
    ['#/goals', 'Savings goals', 'How long a goal takes, and what monthly saving grows into.'],
    ['#/guide', 'Guide & figures', 'The 50/30/20 rule and what an average household actually spends.'],
  ]) {
    const a = document.createElement('a');
    a.className = 'link-card';
    a.href = href;
    const b = document.createElement('b');
    b.textContent = title;
    const s = document.createElement('span');
    s.textContent = desc;
    const g = document.createElement('span');
    g.className = 'go';
    g.textContent = 'Open →';
    a.append(b, s, g);
    links.appendChild(a);
  }
  frag.appendChild(links);
  return frag;
}

/* ---------------- planner ---------------- */
function viewPlanner() {
  const frag = document.createDocumentFragment();
  const t = document.createElement('h2');
  t.className = 'section-title';
  t.textContent = 'Budget planner';
  const lede = document.createElement('p');
  lede.className = 'section-lede';
  lede.textContent = 'Type your monthly take-home pay and what you spend in each category. The totals, the savings rate and the guideline checks update as you type.';
  frag.append(t, lede);

  const p = panel('Your monthly figures', 'Amounts per month, after tax. The starting figures are the sample household\'s plan.');
  const form = document.createElement('form');
  form.className = 'tool';
  form.addEventListener('submit', (e) => e.preventDefault());
  const mkField = (key, label, hint) => {
    const f = document.createElement('div');
    f.className = 'field';
    const lab = document.createElement('label');
    lab.htmlFor = 'f-' + key;
    lab.textContent = label;
    if (hint) {
      const s = document.createElement('span');
      s.textContent = hint;
      lab.appendChild(s);
    }
    const input = document.createElement('input');
    input.id = 'f-' + key;
    input.type = 'number';
    input.min = '0';
    input.step = '10';
    input.value = String(state.planner[key]);
    input.addEventListener('input', () => {
      const v = Number(input.value);
      state.planner[key] = Number.isFinite(v) && v >= 0 ? v : 0;
      update();
    });
    f.append(lab, input);
    return f;
  };
  form.appendChild(mkField('income', 'Take-home income', 'Everything that lands in your accounts'));
  for (const c of CATEGORIES) form.appendChild(mkField(c.key, c.label, c.group === 'needs' ? 'A need' : 'A want'));
  p.appendChild(form);

  const result = document.createElement('div');
  result.className = 'result-box';
  result.id = 'planner-result';
  p.appendChild(result);
  frag.appendChild(p);

  const guidePanel = panel('The guidelines used', 'Rules of thumb from the guide page — checks, not instructions.');
  const ul = document.createElement('ul');
  ul.className = 'guide-list';
  for (const [name, share, desc] of GUIDELINES) {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = `${name} — ${share}. `;
    li.append(b, document.createTextNode(desc));
    ul.appendChild(li);
  }
  guidePanel.appendChild(ul);
  frag.appendChild(guidePanel);

  function update() {
    const v = state.planner;
    const total = CATEGORIES.reduce((s, c) => s + (v[c.key] || 0), 0);
    const left = v.income - total;
    const needs = CATEGORIES.filter((c) => c.group === 'needs').reduce((s, c) => s + (v[c.key] || 0), 0);
    const wants = total - needs;
    const pct = (x) => (v.income > 0 ? Math.round((x / v.income) * 100) : 0);
    const flag = (ok, label) => `<span class="flag ${ok ? 'ok' : 'high'}">${label}</span>`;
    result.innerHTML =
      `<div class="big">${money(left)} left each month</div>` +
      `<p>Planned spending ${money(total)} of ${money(v.income)} income — a savings rate of <b>${pct(left)}%</b>.` +
      flag(pct(left) >= 20, pct(left) >= 20 ? 'meets the 20% guideline' : 'below the 20% guideline') + `</p>` +
      `<p>Needs ${money(needs)} (${pct(needs)}%) ${flag(pct(needs) <= 55, pct(needs) <= 55 ? 'near the 50% mark' : 'well over the 50% mark')} · ` +
      `Wants ${money(wants)} (${pct(wants)}%) ${flag(pct(wants) <= 35, pct(wants) <= 35 ? 'near the 30% mark' : 'over the 30% mark')}</p>` +
      `<p>Housing takes ${pct(v.housing || 0)}% of take-home ${flag(pct(v.housing || 0) <= 30, pct(v.housing || 0) <= 30 ? 'within the 30% ceiling' : 'over the 30% ceiling')}</p>` +
      (left < 0 ? `<p><b>The plan spends ${money(-left)} more than it earns</b> — trim a category or raise income before this becomes debt.</p>` : '');
  }
  update();
  return frag;
}

/* ---------------- expenses ---------------- */
function viewExpenses() {
  const frag = document.createDocumentFragment();
  const t = document.createElement('h2');
  t.className = 'section-title';
  t.textContent = 'Expense tracker';
  const lede = document.createElement('p');
  lede.className = 'section-lede';
  lede.textContent = 'The sample month\'s entries. Add your own with the form, filter by category, and remove entries with the delete button — totals follow every change.';
  frag.append(t, lede);

  const totals = new Map(CATEGORIES.map((c) => [c.key, 0]));
  for (const e of state.expenses) totals.set(e.cat, (totals.get(e.cat) ?? 0) + e.amount);
  const total = [...totals.values()].reduce((s, v) => s + v, 0);
  const biggest = CATEGORIES.reduce((a, c) => ((totals.get(c.key) ?? 0) > (totals.get(a.key) ?? 0) ? c : a), CATEGORIES[0]);
  frag.appendChild(statCards([
    { label: 'Total logged', value: money(total), sub: `${state.expenses.length} entries`, note: 'Sample month + your additions' },
    { label: 'Biggest category', value: biggest.label, sub: money(totals.get(biggest.key) ?? 0), note: 'Where most money goes' },
    { label: 'Average entry', value: money(state.expenses.length ? total / state.expenses.length : 0), sub: 'Per logged expense', note: 'Small leaks add up' },
  ]));

  const p = panel('Entries', null);
  const addRow = document.createElement('div');
  addRow.className = 'add-row';
  const dayIn = document.createElement('input');
  dayIn.type = 'number'; dayIn.min = '1'; dayIn.max = '31'; dayIn.placeholder = 'Day'; dayIn.setAttribute('aria-label', 'Day of month');
  const whatIn = document.createElement('input');
  whatIn.type = 'text'; whatIn.placeholder = 'What was it?'; whatIn.setAttribute('aria-label', 'Description');
  const catSel = document.createElement('select');
  catSel.setAttribute('aria-label', 'Category');
  for (const c of CATEGORIES) {
    const o = document.createElement('option');
    o.value = c.key; o.textContent = c.label;
    catSel.appendChild(o);
  }
  const amtIn = document.createElement('input');
  amtIn.type = 'number'; amtIn.min = '0'; amtIn.step = '1'; amtIn.placeholder = 'Amount $'; amtIn.setAttribute('aria-label', 'Amount');
  const addBtn = document.createElement('button');
  addBtn.className = 'add-btn';
  addBtn.textContent = 'Add entry';
  addBtn.addEventListener('click', () => {
    const amount = Number(amtIn.value);
    const day = Math.min(31, Math.max(1, Number(dayIn.value) || 1));
    if (!Number.isFinite(amount) || amount <= 0 || whatIn.value.trim() === '') return;
    state.expenses.push({ day, what: whatIn.value.trim(), cat: catSel.value, amount });
    state.expenses.sort((x, y) => x.day - y.day);
    render();
  });
  addRow.append(dayIn, whatIn, catSel, amtIn, addBtn);
  p.appendChild(addRow);

  const controls = document.createElement('div');
  controls.className = 'controls';
  for (const key of ['all', ...CATEGORIES.map((c) => c.key)]) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = key === 'all' ? 'All categories' : catOf(key).label;
    chip.setAttribute('aria-pressed', String(state.expenseFilter === key));
    chip.addEventListener('click', () => { state.expenseFilter = key; render(); });
    controls.appendChild(chip);
  }
  p.appendChild(controls);

  const rows = state.expenses.filter((e) => state.expenseFilter === 'all' || e.cat === state.expenseFilter);
  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const table = document.createElement('table');
  table.className = 'data';
  table.innerHTML = '<thead><tr><th>Day</th><th>What</th><th>Category</th><th>Amount</th><th></th></tr></thead>';
  const tbody = document.createElement('tbody');
  for (const e of rows) {
    const tr = document.createElement('tr');
    const cells = [String(e.day), e.what, catOf(e.cat).label, money(e.amount)];
    cells.forEach((v, i) => {
      const td = document.createElement('td');
      td.textContent = v;
      if (i === 1) td.style.textAlign = 'left';
      tr.appendChild(td);
    });
    const td = document.createElement('td');
    const del = document.createElement('button');
    del.className = 'del-btn';
    del.textContent = 'Delete';
    del.addEventListener('click', () => {
      state.expenses.splice(state.expenses.indexOf(e), 1);
      render();
    });
    td.appendChild(del);
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  p.appendChild(wrap);
  const shownTotal = rows.reduce((s, e) => s + e.amount, 0);
  const note = document.createElement('p');
  note.className = 'src';
  note.textContent = `Showing ${rows.length} entries totalling ${money(shownTotal)}.`;
  p.appendChild(note);
  frag.appendChild(p);
  return frag;
}

/* ---------------- goals ---------------- */
function viewGoals() {
  const frag = document.createDocumentFragment();
  const t = document.createElement('h2');
  t.className = 'section-title';
  t.textContent = 'Savings goals';
  const lede = document.createElement('p');
  lede.className = 'section-lede';
  lede.textContent = 'Set a target and a monthly amount: the calculator works out when you get there, and what the same monthly saving becomes over 10, 20 and 30 years.';
  frag.append(t, lede);

  const p = panel('Your goal', 'Growth assumes the return below, compounded monthly, with the saving added at each month\'s end. Returns are an assumption, never a promise.');
  const form = document.createElement('form');
  form.className = 'tool';
  form.addEventListener('submit', (e) => e.preventDefault());
  const result = document.createElement('div');
  result.className = 'result-box';
  const chartBox = document.createElement('div');
  const mkField = (key, label, step) => {
    const f = document.createElement('div');
    f.className = 'field';
    const lab = document.createElement('label');
    lab.htmlFor = 'g-' + key;
    lab.textContent = label;
    const input = document.createElement('input');
    input.id = 'g-' + key;
    input.type = 'number';
    input.min = '0';
    input.step = step;
    input.value = String(state.goal[key]);
    input.addEventListener('input', () => {
      const v = Number(input.value);
      state.goal[key] = Number.isFinite(v) && v >= 0 ? v : 0;
      update();
    });
    f.append(lab, input);
    return f;
  };
  form.append(
    mkField('target', 'Goal amount ($)', '100'),
    mkField('saved', 'Already saved ($)', '100'),
    mkField('monthly', 'Saved each month ($)', '10'),
    mkField('rate', 'Assumed yearly return (%)', '0.5'),
  );
  p.append(form, result, chartBox);
  frag.appendChild(p);

  function update() {
    const { target, saved, monthly, rate } = state.goal;
    const r = rate / 100 / 12;
    let balance = saved;
    let months = 0;
    while (balance < target && months < 1200 && (monthly > 0 || (r > 0 && balance > 0))) {
      balance = balance * (1 + r) + monthly;
      months++;
    }
    const reached = balance >= target;
    const when = new Date();
    when.setMonth(when.getMonth() + months);
    const whenStr = when.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const contributed = saved + monthly * months;
    result.innerHTML = reached
      ? `<div class="big">${months} months — ${whenStr}</div>` +
        `<p>Saving ${money(monthly)} a month takes the pot from ${money(saved)} to ${money(target)} by ${whenStr}. ` +
        `You put in ${money(contributed)}; growth adds about ${money(Math.max(0, balance - contributed))}.</p>`
      : `<div class="big">Not reachable on these figures</div><p>With no monthly saving and no growth, the pot never moves — raise the monthly amount or the assumed return.</p>`;
    const points = [];
    let bal = saved;
    points.push({ x: 0, y: bal });
    for (let yr = 1; yr <= 30; yr++) {
      for (let mo = 0; mo < 12; mo++) bal = bal * (1 + r) + monthly;
      points.push({ x: yr, y: bal });
    }
    chartBox.replaceChildren(
      panel('What the same saving becomes', `${money(monthly)} a month at ${rate}% a year: ${money(points[10].y)} after 10 years, ${money(points[20].y)} after 20, ${money(points[30].y)} after 30.`,
        lineChart(points)),
    );
  }
  update();
  return frag;
}

/* ---------------- guide ---------------- */
function viewGuide() {
  const frag = document.createDocumentFragment();
  const t = document.createElement('h2');
  t.className = 'section-title';
  t.textContent = 'Guide & reference figures';
  const lede = document.createElement('p');
  lede.className = 'section-lede';
  lede.textContent = 'The simple framework behind the planner\'s checks, and what a statistically average household actually spends, so you can compare like with like.';
  frag.append(t, lede);

  const rule = panel('The 50/30/20 rule', 'A widely used budgeting rule of thumb, popularised by Elizabeth Warren\'s "All Your Worth" (2005). Split take-home pay into three buckets:');
  const ul = document.createElement('ul');
  ul.className = 'guide-list';
  for (const [b, rest] of [
    ['50% needs — ', 'rent or mortgage, bills, groceries, transport, minimum payments, insurance.'],
    ['30% wants — ', 'eating out, hobbies, holidays, subscriptions, the nicer version of anything.'],
    ['20% savings — ', 'an emergency fund first (3–6 months of needs is the usual target), then investing and extra debt payoff.'],
  ]) {
    const li = document.createElement('li');
    const bb = document.createElement('b');
    bb.textContent = b;
    li.append(bb, document.createTextNode(rest));
    ul.appendChild(li);
  }
  rule.appendChild(ul);
  const note = document.createElement('p');
  note.className = 'panel-sub';
  note.textContent = 'In high-rent cities needs often pass 50%; the rule still helps by showing which bucket is squeezing the others. The planner on this site checks your figures against it.';
  rule.appendChild(note);
  frag.appendChild(rule);

  const refPanel = panel('What an average household spends', 'Annual averages per household, with the monthly equivalent. Averages hide wide variation — a one-person household and a family of five sit far apart — but they anchor a first budget.');
  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const table = document.createElement('table');
  table.className = 'data';
  table.innerHTML = '<thead><tr><th>Category</th><th>Per year</th><th>Per month</th><th>Share</th></tr></thead>';
  const tbody = document.createElement('tbody');
  const all = REFERENCE[0][1];
  for (const [name, annual] of REFERENCE) {
    const tr = document.createElement('tr');
    for (const v of [name, money(annual), money(annual / 12), name === 'All spending' ? '100%' : Math.round((annual / all) * 100) + '%']) {
      const td = document.createElement('td');
      td.textContent = v;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  refPanel.appendChild(wrap);
  const src = document.createElement('p');
  src.className = 'src';
  src.textContent = 'Source: ' + REFERENCE_NOTE;
  refPanel.appendChild(src);
  frag.appendChild(refPanel);

  const tips = panel('Five habits that make budgets stick', null);
  const tul = document.createElement('ul');
  tul.className = 'guide-list';
  for (const s of [
    'Pay the savings bucket first, on payday — what is left at month-end is rarely saved.',
    'Track for one honest month before cutting anything; the tracker page shows why.',
    'Cap the two or three categories that actually leak, not all of them.',
    'Keep a small "fun" line and defend it — a budget with no slack breaks completely instead of bending.',
    'Review monthly for ten minutes: move one figure, then stop.',
  ]) {
    const li = document.createElement('li');
    li.textContent = s;
    tul.appendChild(li);
  }
  tips.appendChild(tul);
  frag.appendChild(tips);
  return frag;
}

/* ---------------- router ---------------- */
const ROUTES = {
  '/': ['home', viewHome],
  '/planner': ['planner', viewPlanner],
  '/expenses': ['expenses', viewExpenses],
  '/goals': ['goals', viewGoals],
  '/guide': ['guide', viewGuide],
};
function render() {
  const path = location.hash.replace(/^#/, '') || '/';
  const [nav, view] = ROUTES[path] ?? ROUTES['/'];
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('data-nav') === nav);
  });
  app.replaceChildren(view());
}
window.addEventListener('hashchange', render);
render();
