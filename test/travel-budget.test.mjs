import test, {before, after} from 'node:test'
import assert from 'node:assert/strict'
import {budget, estimate} from '../src/travel-budget.mjs'

// Minimal DOM: only the operations the module uses. Anything else throws.
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.events = {}; this.text = ''; this.value = '' }
  get textContent() { return this.text + this.children.map(n => n.textContent).join('') }
  set textContent(v) { this.children = []; this.text = String(v) }
  get valueAsNumber() { return this.value === '' ? NaN : Number(this.value) }
  append(node) { node.parent = this; this.children.push(node) }
  replaceChildren(...nodes) { this.text = ''; this.children = []; nodes.forEach(n => this.append(n)) }
  setAttribute(k, v) { this.attrs[k] = String(v) }
  removeAttribute(k) { delete this.attrs[k] }
  addEventListener(k, f) { this.events[k] = f }
  all(tag) { return this.children.flatMap(n => [...(n.tag === tag ? [n] : []), ...n.all(tag)]) }
}
const original = globalThis.document
before(() => { globalThis.document = {createElement: tag => new Element(tag)} })
after(() => { globalThis.document = original })

const render = (lang = 'en') => {
  const host = new Element('div')
  budget(host, lang)
  const inputs = host.all('input')
  return {
    host, inputs,
    outputs: () => host.all('output').map(n => n.textContent),
    warning: () => host.all('p').find(n => n.attrs.role === 'status').textContent,
    enter(i, value) { inputs[i].value = String(value); inputs[i].events.input() },
    reset() { host.all('button')[0].events.click() }
  }
}
const defaults = ['2', '3', '1', '1200', '400', '300', '0']
const example = ['฿8,000', '฿4,000', '฿3,600', '฿3,200', '฿1,200', '฿0']

test('arithmetic matches the default example, day trips and unrounded shares', () => {
  assert.deepEqual(estimate([2, 3, 1, 1200, 400, 300, 0]), {items: [3600, 3200, 1200, 0], total: 8000, share: 4000})
  assert.deepEqual(estimate([1, 0, 1, 1200, 400, 300, 50]), {items: [0, 400, 300, 50], total: 750, share: 750})
  assert.equal(estimate([3, 0, 0, 0, 0, 0, 100]).share, 100 / 3)
})

test('the largest accepted trip stays an exact integer', () => {
  const {total} = estimate([100, 365, 100, 999999, 999999, 999999, 99999999])
  assert.equal(BigInt(total), 365n * 100n * 999999n + 366n * 101n * 999999n + 99999999n)
  assert.ok(Number.isSafeInteger(total))
})

test('renders the expected structure without a heading or accordion', () => {
  const {host, inputs, outputs} = render()
  const grid = host.children.find(n => n.attrs.class === 'multi')
  assert.deepEqual(grid.children.map(n => n.tag), Array(7).fill('label'))
  assert.deepEqual(inputs.map(n => n.value), defaults)
  assert.ok(inputs.every(n => n.parent.tag === 'label' && n.attrs.step === '1' && 'required' in n.attrs))
  assert.deepEqual(inputs.map(n => [n.attrs.min, n.attrs.max]), [
    ['1', '100'], ['0', '365'], ['0', '100'], ['0', '999999'], ['0', '999999'], ['0', '999999'], ['0', '99999999']
  ])
  assert.ok(host.all('output').every(n => n.parent.tag === 'p'))
  assert.deepEqual(outputs(), example)
  for (const tag of ['h1', 'h2', 'h3', 'details', 'summary']) assert.equal(host.all(tag).length, 0)
})

test('editing recalculates and drops the example marker; reset restores both', () => {
  const page = render()
  assert.match(page.host.textContent, /Example figures/)
  page.enter(0, 3)
  assert.deepEqual(page.outputs(), ['฿9,600', '฿3,200', '฿3,600', '฿4,800', '฿1,200', '฿0'])
  assert.doesNotMatch(page.host.textContent, /Example figures/)
  page.enter(6, 100)
  assert.equal(page.outputs()[1], '฿3,233.33')
  page.enter(1, '')
  page.reset()
  assert.deepEqual(page.inputs.map(n => n.value), defaults)
  assert.deepEqual(page.outputs(), example)
  assert.equal(page.warning(), '')
  assert.ok(page.inputs.every(n => !('aria-invalid' in n.attrs)))
  assert.match(page.host.textContent, /Example figures/)
})

test('both bounds are accepted; empty, fractional and out-of-range values are rejected', () => {
  const max = [100, 365, 100, 999999, 999999, 999999, 99999999]
  max.forEach((limit, i) => {
    const min = i ? 0 : 1
    const page = render()
    for (const good of [min, limit]) {
      page.enter(i, good)
      assert.equal(page.warning(), '')
      assert.ok(!page.outputs().includes('—'))
    }
    for (const bad of ['', '1.5', min - 1, limit + 1]) {
      page.enter(i, bad)
      assert.deepEqual(page.outputs(), Array(6).fill('—'))
      assert.equal(page.inputs[i].attrs['aria-invalid'], 'true')
      assert.match(page.warning(), /whole number/)
    }
  })
})

test('all four locales are complete and distinct; unknown locales use English', () => {
  const pages = ['en', 'zh', 'ja', 'ru'].map(lang => render(lang))
  assert.equal(new Set(pages.map(p => p.host.textContent)).size, 4)
  for (const page of pages) {
    assert.ok(page.host.all('label').every(n => n.textContent))
    page.enter(0, 0)
    assert.ok(page.warning().includes(page.host.all('label')[0].textContent))
    assert.doesNotMatch(page.host.textContent, /undefined|[{}]/)
  }
  for (const lang of ['th', undefined, 'constructor']) assert.equal(render(lang).host.textContent, render('en').host.textContent)
})

test('rendering twice does not duplicate the calculator', () => {
  const {host} = render()
  budget(host, 'ja')
  assert.equal(host.all('input').length, 7)
  assert.equal(host.all('button').length, 1)
})
