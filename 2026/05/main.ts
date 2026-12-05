function execute(value: string, button: string) {
  if (button === 'bksp') {
    const sliced = value.slice(0, -1)
    return sliced.length === 0 ? '0' : sliced
  } else if (button === 'oct') {
    const parsed = parseInt(value)
    return isNaN(parsed) ? '0' : parsed.toString(8)
  } else if (button.startsWith('*')) {
    const product = parseInt(value) * parseInt(button.split('*')[1]!)
    return isNaN(product) ? '0' : product.toString()
  } else if (button.startsWith('/')) {
    const floored = Math.floor(parseInt(value) / parseInt(button.split('/')[1]!))
    return isNaN(floored) ? '0' : floored.toString()
  } else if (button.split('->').length > 1) {
    const [a, b] = button.split('->')
    return value.replaceAll(a!, b!)
  } else {
    return value === '0' ? button : [value, button].join('')
  }
}

function p1(input: string[]) {
  const startButtons = input.filter(
    (b) => b.split('->').length === 1 && !b.startsWith('/') && !b.startsWith('*') && b !== 'bksp' && b !== 'oct',
  )

  const values = new Set<string>()
  for (const startButton of startButtons) {
    const buttons = [startButton]
    const result = buttons.reduce((acc, cur) => execute(acc, cur), '0')
    values.add(result)

    for (const button1 of input) {
      const buttons = [startButton, button1]
      const result = buttons.reduce((acc, cur) => execute(acc, cur), '0')
      values.add(result)

      for (const button2 of input) {
        const buttons = [startButton, button1, button2]
        const result = buttons.reduce((acc, cur) => execute(acc, cur), '0')
        values.add(result)
      }
    }
  }

  return new Array(...values)
    .map((x) => parseInt(x))
    .filter((x) => !isNaN(x))
    .reduce((acc, cur) => (acc += cur), 0)
}

function p2(input: string[]) {
  const queue = ['0']
  const cache = new Set<string>()

  while (queue.length > 0) {
    const value = queue.splice(0, 1)[0]!
    cache.add(value)

    for (const button of input) {
      const result = execute(value, button)
      if (result.length > 4) continue
      if (cache.has(result)) continue
      queue.push(result)
    }
  }

  return new Array(...cache)
    .map((x) => parseInt(x))
    .filter((x) => !isNaN(x))
    .reduce((acc, cur) => (acc += cur), 0)
}

// const text = '[9] [*9] [/2] [1->9] [oct] [bksp]'
const text = '[4] [*9] [6] [/2] [1->9] [*7] [0->9] [oct] [bksp]'

const input = text.split(' ').map((x) => x.slice(1, -1))

console.log({ p1: p1(input), p2: p2(input) })
