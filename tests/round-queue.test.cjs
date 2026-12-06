const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { fresh, list, phases, change, restore } = require('../src/round-queue.js');

test('Jerarquiza los pendientes de cinco casos y permite filtrar por tipo', () => {
  const s = fresh();
  assert.deepEqual(list(s).map(t => t.code), ['R05', 'S01', 'P06', 'A03', 'I02']);
  assert.deepEqual(list(s, 'transfer').map(t => t.code), ['S01', 'P06']);
  assert.equal(list(s, 'all', true).length, 0);
});

test('Defiere con responsable y hora, sin duplicar, y el cierre limpia la entrega', () => {
  let s = fresh();
  const form = { id: 'I02-cost', kind: 'defer', owner: 'Coordinación UCI', hours: 1 };
  s = change(s, form);
  assert.deepEqual(list(s, 'all', true).map(t => [t.code, t.owner, t.due]), [['I02', 'Coordinación UCI', 9]]);
  s = change(s, form);
  assert.equal(list(s, 'all', true).length, 1);
  s = change(s, { id: form.id, kind: 'resolve' });
  assert.equal(list(s).some(t => t.id === form.id), false);
  assert.equal(list(s, 'all', true).length, 0);
  assert.equal(s.tasks.find(t => t.id === form.id).closed, 8);
  assert.strictEqual(change(s, form), s);
  assert.deepEqual(restore(JSON.stringify(s)), s);
});

test('Mide las dos esperas; asignar no equivale a confirmar recepción', () => {
  let s = fresh();
  const id = 'S01-transfer';
  const task = () => s.tasks.find(t => t.id === id);
  assert.strictEqual(change(s, { id, kind: 'receive' }), s);
  assert.deepEqual(phases(task(), s.hour), { toBed: 4, toReception: null, total: 4 });
  s = change(s, { id, kind: 'assign' });
  assert.equal(task().owner, 'Enfermería de hospitalización');
  assert.equal(task().received, null);
  s = change(s, { kind: 'advance' });
  assert.deepEqual(phases(task(), s.hour), { toBed: 4, toReception: 0.5, total: 4.5 });
  s = change(s, { id, kind: 'receive' });
  assert.equal(task().received, 8.5);
  assert.equal(task().status, 'closed');
  s = change(s, { kind: 'advance' });
  assert.deepEqual(phases(task(), s.hour), { toBed: 4, toReception: 0.5, total: 4.5 });
  assert.deepEqual(list(s, 'transfer').map(t => t.code), ['P06']);
});

test('Los controles HTML aparecen antes del mapa y el hospital acepta el estado del turno', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'src/app.js'), 'utf8');
  assert.ok(html.indexOf('id="roundQueue"') > 0);
  assert.ok(html.indexOf('id="roundQueue"') < html.indexOf('id="atlasMap"'));
  assert.ok(html.indexOf('src="./src/round-queue.js"') > html.indexOf('src="./src/app.js"'));
  assert.match(main, /CdoRoundQueue\?\.atlasState\(a\.id\)/);
});

test('La bandeja conecta sus controles con el mapa y el historial del turno', () => {
  const vm = require('node:vm');
  const els = new Map(), storage = new Map();
  function el(tag = 'div') {
    return {
      tag, children: [], events: {}, checked: false, value: '', hidden: false,
      _text: '', attrs: {},
      set textContent(t) { this._text = t; this.children = []; },
      get textContent() { return this._text + this.children.map(c => c.textContent).join(' '); },
      append(...nodes) { this.children.push(...nodes); },
      add(option) { this.children.push(option); if (option.selected || !this.value) this.value = option.value; },
      replaceChildren() { this.children = []; this._text = ''; },
      setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener(event, fn) { this.events[event] = fn; },
      click() { this.events.click?.(); },
      focus() {},
      scrollIntoView() {}
    };
  }
  const get = id => { if (!els.has(id)) els.set(id, el()); return els.get(id); };
  const context = {
    window: {},
    document: { getElementById: get, createElement: el },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    Option: class { constructor(text, value, _, selected) { this.textContent = text; this.value = value; this.selected = selected; } },
    atlasById: { S01: {} }, atlasPick: code => { context.selected = code; }, atlasUI: () => { context.redrawn = true; },
    missionStage: -1
  };
  get('queueFilter').value = 'all';
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'round-queue.js'), 'utf8');
  vm.runInNewContext(app, context);
  const cards = get('queueCards'), find = (n, label) => {
    if (n.tag === 'button' && n.textContent === label) return n;
    for (const child of n.children || []) { const b = find(child, label); if (b) return b; }
  };
  const caseCard = (code) => cards.children.find(n => n.textContent.includes(code + ' ·'));
  find(caseCard('S01'), 'Ver avatar').click();
  assert.equal(context.selected, 'S01');
  assert.equal(context.window.CdoRoundQueue.atlasState('S01').room, 'icu');
  find(caseCard('S01'), 'Asignar H-401').click();
  assert.match(caseCard('S01').textContent, /Enfermería de hospitalización/);
  assert.equal(context.window.CdoRoundQueue.atlasState('S01').room, 'icu');
  get('queueAdvance').click();
  find(caseCard('S01'), 'Confirmar recepción').click();
  assert.equal(context.window.CdoRoundQueue.atlasState('S01').room, 'ward');
  assert.equal(caseCard('S01'), undefined);
  assert.match(get('queueHistory').textContent, /S01.*Traslado completado.*0,5 h/);
  get('queueMapExit').click();
  assert.equal(context.window.CdoRoundQueue.atlasState('S01'), null);
  assert.equal(restore(storage.get('cdo-round-queue-v1')).tasks.find(t => t.code === 'S01').status, 'closed');
});
