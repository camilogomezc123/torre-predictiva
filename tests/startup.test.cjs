const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

test('El arranque muestra las pestañas, el costeo y el presupuesto', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const end = app.indexOf('function proyectarCambio');
  assert.ok(end > 0);
  const create = (value = '') => ({
    value, children: [], validity: { valid: true }, textContent: '',
    append(...children) { this.children.push(...children); },
    add(child) { this.children.push(child); },
    setAttribute() {},
    get valueAsNumber() { return Number(this.value); }
  });
  const names = ['nav', 'unidad', 'perfiles', 'catalogo', 'budgetfields',
    'alternativa', 'cobertura', 'hora', 'oc', 'vol', 'cost', 'comparacion', 'nomina', 'budget'];
  const dom = Object.fromEntries(names.map(name => [name, create()]));
  dom.hora.value = '95000';
  dom.oc.value = '95';
  dom.vol.value = '10';
  const panes = ['Trayectoria individual', 'Presupuesto'].map(tab => ({ dataset: { tab } }));
  const context = {
    ...dom,
    Option: class { constructor(label, value) { this.label = label; this.value = value; } },
    document: {
      getElementById: id => dom[id],
      querySelectorAll: () => panes,
      createElement: () => create(),
      addEventListener() {}
    }
  };
  vm.runInNewContext(app.slice(0, end), context, { filename: 'app.js' });
  assert.equal(dom.nav.children.length, panes.length);
  assert.ok(dom.perfiles.children.some(el => el.textContent === 'Criterio de piso · días'));
  assert.match(dom.cost.textContent, /Costo parcial del episodio/);
  assert.match(dom.budget.textContent, /Ocupación requerida/);
});
