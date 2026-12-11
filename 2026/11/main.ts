import { readFileSync } from 'node:fs'

function parseRules(input: string[]) {
  return input.map((x) => {
    const [_0, _1, param0, sign, param1] = x.split(' ')
    const condition = x.split('if ')[1]

    const base = { param0: param0!, sign, param1: param1! }

    if (!condition) return { ...base, condition: null } as const

    const [_2, conditionCheck, conditionParam] = condition.split(' ')
    return { ...base, condition: { check: conditionCheck!, value: parseInt(conditionParam!) } } as const
  })
}

function p1(input: string[]) {
  const rules = parseRules(input)

  return rules.reduce((acc, cur) => {
    if (cur.condition && (cur.condition.check === '<' ? !(acc < cur.condition.value) : !(acc > cur.condition.value))) {
      return acc
    }

    const param0 = cur.param0 === 'acc' ? acc : parseInt(cur.param0)
    const param1 = cur.param1 === 'acc' ? acc : parseInt(cur.param1)

    return cur.sign === '+' ? param0 + param1 : param0 - param1
  }, 2026)
}

function p2(input: string[]) {
  const rules = parseRules(input).reverse()
  let ranges: [number, number][] = [[2026, 2026]]

  for (const cur of rules) {
    const next: [number, number][] = []

    for (const [min, max] of ranges) {
      let start: number
      let end: number

      if (cur.sign === '+') {
        const value = parseInt(cur.param0 === 'acc' ? cur.param1 : cur.param0)
        start = min - value
        end = max - value
      } else if (cur.param0 === 'acc') {
        const value = parseInt(cur.param1)
        start = min + value
        end = max + value
      } else {
        const value = parseInt(cur.param0)
        start = value - max
        end = value - min
      }

      if (cur.condition) {
        const { check, value } = cur.condition

        if (check === '<') {
          end = Math.min(end, value - 1)
          next.push([Math.max(min, value), max])
        } else {
          start = Math.max(start, value + 1)
          next.push([min, Math.min(max, value)])
        }
      }

      next.push([start, end])
    }

    const valid = next.filter(([min, max]) => min <= max).sort((a, b) => a[0] - b[0])
    ranges = []

    for (const [min, max] of valid) {
      const last = ranges.at(-1)

      if (last && min <= last[1] + 1) {
        last[1] = Math.max(last[1], max)
      } else {
        ranges.push([min, max])
      }
    }
  }

  return ranges.reduce((acc, [min, max]) => acc + max - min + 1, 0)
}

const text = readFileSync('input.txt', 'utf8')
// const text = `
// acc = acc + 48 if acc < 460
// acc = 1538 - acc
// acc = 2109 - acc if acc > 1055
// acc = acc + 513
// acc = acc + -8 if acc > 1554
// acc = 3937 - acc
// acc = 4773 - acc if acc > 2385
// acc = acc + 1 if acc > 2380
// acc = 4765 - acc if acc < 2382
// acc = acc + -1 if acc < 2384
// acc = 4769 - acc if acc < 2385
// acc = acc + -359
// `

const input = text.trim().split('\n')

console.log({ p1: p1(input), p2: p2(input) })
