// @ts-self-types="../index.d.ts"
const text = {
  en: {
    intro: 'Estimate your trip in Thai baht. The amounts shown are examples, so replace them with your own quotes. Food and transport cover one more day than the number of nights. Enter 0 nights for a day trip.',
    fields: ['Travellers', 'Nights', 'Rooms', 'Room rate per night (THB)', 'Food per person per day (THB)', 'Daily transport for the group (THB)', 'Other group costs, such as flights and tickets (THB)'],
    costs: ['Trip total', 'Per person', 'Accommodation', 'Food', 'Transport', 'Other'],
    example: 'Example figures', reset: 'Reset to example',
    warning: 'Enter a whole number from {min} to {max}: {field}', colon: ': '
  },
  zh: {
    intro: '按泰铢估算整趟行程。默认数字是示例，请换成你自己的报价。餐饮和交通按住宿晚数加一天计算，当天往返填 0 晚。',
    fields: ['出行人数', '住宿晚数', '房间数', '每间每晚房费（泰铢）', '每人每天餐费（泰铢）', '全组每天交通费（泰铢）', '全组其他费用，如机票、门票（泰铢）'],
    costs: ['预计总额', '平均每人', '住宿', '餐饮', '交通', '其他'],
    example: '当前为示例数字', reset: '恢复示例',
    warning: '“{field}”请填写 {min} 至 {max} 的整数', colon: '：'
  },
  ja: {
    intro: '旅行全体の費用をタイバーツで見積もります。初期値は例なので、実際の料金に書き換えてください。食費と交通費は宿泊数に 1 日を加えた日数で計算します。日帰りの場合は 0 泊と入力してください。',
    fields: ['人数', '宿泊数', '部屋数', '1 室 1 泊の料金（バーツ）', '1 人 1 日の食費（バーツ）', 'グループ全体の 1 日の交通費（バーツ）', '航空券や入場料など、グループ全体のその他の費用（バーツ）'],
    costs: ['旅行の総額', '1 人あたり', '宿泊費', '食費', '交通費', 'その他'],
    example: '入力例で計算しています', reset: '入力例に戻す',
    warning: '「{field}」には {min}～{max} の整数を入力してください', colon: '：'
  },
  ru: {
    intro: 'Рассчитайте бюджет поездки в тайских батах. Указанные суммы приведены для примера, замените их своими. Питание и транспорт считаются на один день больше, чем число ночей. Для поездки на один день укажите 0 ночей.',
    fields: ['Число путешественников', 'Число ночей', 'Число номеров', 'Цена номера за ночь (бат)', 'Питание на человека в день (бат)', 'Транспорт на всю группу в день (бат)', 'Прочие расходы группы, например авиабилеты и входные билеты (бат)'],
    costs: ['Итого за поездку', 'На человека', 'Проживание', 'Питание', 'Транспорт', 'Прочее'],
    example: 'Расчёт по примеру', reset: 'Вернуть пример',
    warning: 'Введите целое число от {min} до {max}: {field}', colon: ': '
  }
}

// [example, min, max], in the same order as the field labels.
const limits = [
  [2, 1, 100], [3, 0, 365], [1, 0, 100], [1200, 0, 999999],
  [400, 0, 999999], [300, 0, 999999], [0, 0, 99999999]
]

// Whole baht inputs. Only the displayed per-person share is rounded.
export function estimate([people, nights, rooms, rate, meals, rides, other]) {
  const days = nights + 1
  const items = [nights * rooms * rate, days * people * meals, days * rides, other]
  const total = items.reduce((a, b) => a + b, 0)
  return {items, total, share: total / people}
}

// Replaces the contents of host with the calculator.
export function budget(host, lang) {
  if (!Object.hasOwn(text, lang)) lang = 'en'
  const t = text[lang]
  const number = new Intl.NumberFormat({en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', ru: 'ru-RU'}[lang], {maximumFractionDigits: 2})
  const make = (parent, tag, content = '', attrs = {}) => {
    const node = document.createElement(tag)
    node.textContent = content
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
    parent.append(node)
    return node
  }

  host.replaceChildren()
  make(host, 'p', t.intro)
  const grid = make(host, 'div', '', {class: 'multi'})
  const inputs = limits.map(([value, min, max], i) => {
    const input = make(make(grid, 'label', t.fields[i]), 'input', '', {
      type: 'number', inputmode: 'numeric', step: '1', min, max, required: '', autocomplete: 'off'
    })
    input.value = String(value)
    return input
  })
  const example = make(host, 'p')
  const warning = make(host, 'p', '', {role: 'status'})
  const results = make(host, 'div', '', {'aria-live': 'polite', 'aria-atomic': 'true'})
  const outputs = t.costs.map(title => make(make(results, 'p', title + t.colon), 'output'))
  const reset = make(host, 'button', t.reset, {type: 'button'})

  function update() {
    const values = inputs.map(input => input.valueAsNumber)
    const valid = values.map((n, i) => Number.isInteger(n) && n >= limits[i][1] && n <= limits[i][2])
    inputs.forEach((input, i) => {
      if (valid[i]) input.removeAttribute('aria-invalid')
      else input.setAttribute('aria-invalid', 'true')
    })
    example.textContent = values.every((n, i) => n === limits[i][0]) ? t.example : ''
    const bad = valid.indexOf(false)
    if (bad >= 0) {
      const words = {field: t.fields[bad], min: number.format(limits[bad][1]), max: number.format(limits[bad][2])}
      warning.textContent = t.warning.replace(/\{(\w+)\}/g, (_, key) => words[key])
      for (const output of outputs) output.textContent = '—'
      return
    }
    warning.textContent = ''
    const {items, total, share} = estimate(values)
    ;[total, share, ...items].forEach((n, i) => { outputs[i].textContent = '฿' + number.format(n) })
  }

  for (const input of inputs) input.addEventListener('input', update)
  reset.addEventListener('click', () => {
    inputs.forEach((input, i) => { input.value = String(limits[i][0]) })
    update()
  })
  update()
}
