import { readFileSync } from 'node:fs'

function prepareMainboard(input: string[][]) {
  let mainboard = input

  while (true) {
    const before = mainboard.map((x) => x.join('')).join('\n')

    for (let row = 0; row < mainboard.length; row++) {
      for (let col = 0; col < mainboard.length; col++) {
        const cur = mainboard[row]![col]
        if (cur !== '.') continue

        const up = mainboard[row - 1]?.[col] ?? '#'
        const down = mainboard[row + 1]?.[col] ?? '#'
        const left = mainboard[row]?.[col - 1] ?? '#'
        const right = mainboard[row]?.[col + 1] ?? '#'

        const blockedUp = ['#', '-', 'J', 'L'].includes(up)
        const blockedDown = ['#', '-', 'F', '7'].includes(down)
        const blockedLeft = ['#', '|', 'J', '7'].includes(left)
        const blockedRight = ['#', '|', 'F', 'L'].includes(right)

        const connectUp = ['|', 'F', '7'].includes(up)
        const connectDown = ['|', 'J', 'L'].includes(down)
        const connectLeft = ['-', 'F', 'L'].includes(left)
        const connectRight = ['-', 'J', '7'].includes(right)

        if (blockedUp && blockedLeft) mainboard[row]![col] = 'F'
        if (blockedUp && blockedRight) mainboard[row]![col] = '7'
        if (blockedDown && blockedLeft) mainboard[row]![col] = 'L'
        if (blockedDown && blockedRight) mainboard[row]![col] = 'J'

        if (connectUp && connectDown) mainboard[row]![col] = '|'
        if (connectLeft && connectRight) mainboard[row]![col] = '-'

        if (connectDown && connectRight) mainboard[row]![col] = 'F'
        if (connectDown && connectLeft) mainboard[row]![col] = '7'
        if (connectUp && connectRight) mainboard[row]![col] = 'L'
        if (connectUp && connectLeft) mainboard[row]![col] = 'J'

        if (connectUp && blockedDown && blockedLeft && (right === '.' || connectRight)) mainboard[row]![col] = 'L'
        if (connectUp && blockedDown && (left === '.' || connectLeft) && blockedRight) mainboard[row]![col] = 'J'
        if (blockedUp && connectDown && blockedLeft && (right === '.' || connectRight)) mainboard[row]![col] = 'F'
        if (blockedUp && connectDown && (left === '.' || connectLeft) && blockedRight) mainboard[row]![col] = '7'

        if (blockedLeft && blockedRight) mainboard[row]![col] = '|'
        if (blockedUp && blockedDown) mainboard[row]![col] = '-'
      }
    }
    const after = mainboard.map((x) => x.join('')).join('\n')

    if (before === after) break
  }

  return mainboard
}

function calculateCost(mainboard: string[][]) {
  const costMap: Record<string, number> = { '.': 0, '#': 0, '|': 2, '-': 3, F: 5, '7': 7, L: 11, J: 13 }

  const cost = mainboard
    .flat()
    .reduce((acc, cur, i) => acc + costMap[cur]! * (1 + (Math.floor(i / mainboard.length) + (i % mainboard.length) * 1000)), 0)

  return cost
}

function loopLength(mainboard: string[][], start: [number, number]) {
  const [row, col] = start
  const piece = mainboard[row]![col]

  let next: [number, number]

  if (piece === '|' || piece === 'L' || piece === 'J') {
    next = [row - 1, col] // Up
  } else if (piece === '-' || piece === 'F') {
    next = [row, col + 1] // Right
  } else if (piece === '7') {
    next = [row + 1, col] // Down
  } else {
    return null
  }

  const path: [number, number][] = [start, next]

  while (true) {
    const previousLength = path.length
    const last = path.at(-2)!
    const cursor = path.at(-1)!

    const cameFrom =
      cursor[0] === last[0] && cursor[1] - 1 === last[1]
        ? 'left'
        : cursor[0] === last[0] && cursor[1] + 1 === last[1]
          ? 'right'
          : cursor[0] - 1 === last[0] && cursor[1] === last[1]
            ? 'up'
            : 'down'

    const value = mainboard[cursor[0]]?.[cursor[1]]

    if (cameFrom === 'left' && value === '-') path.push([cursor[0], cursor[1] + 1])
    if (cameFrom === 'left' && value === '7') path.push([cursor[0] + 1, cursor[1]])
    if (cameFrom === 'left' && value === 'J') path.push([cursor[0] - 1, cursor[1]])

    if (cameFrom === 'right' && value === '-') path.push([cursor[0], cursor[1] - 1])
    if (cameFrom === 'right' && value === 'F') path.push([cursor[0] + 1, cursor[1]])
    if (cameFrom === 'right' && value === 'L') path.push([cursor[0] - 1, cursor[1]])

    if (cameFrom === 'up' && value === '|') path.push([cursor[0] + 1, cursor[1]])
    if (cameFrom === 'up' && value === 'L') path.push([cursor[0], cursor[1] + 1])
    if (cameFrom === 'up' && value === 'J') path.push([cursor[0], cursor[1] - 1])

    if (cameFrom === 'down' && value === '|') path.push([cursor[0] - 1, cursor[1]])
    if (cameFrom === 'down' && value === 'F') path.push([cursor[0], cursor[1] + 1])
    if (cameFrom === 'down' && value === '7') path.push([cursor[0], cursor[1] - 1])

    if (path.length === previousLength) {
      return null // not closed
    }

    if (path.at(-1)![0] === path[0]![0] && path.at(-1)![1] === path[0]![1]) {
      break
    }
  }

  return new Set(path.map((x) => JSON.stringify(x))).size
}

function isCorrectSolution(mainboard: string[][]) {
  if (mainboard.flat().includes('.')) return false

  const pathLoopLength = loopLength(mainboard, [0, 0])
  const totalValidFieldsLength = mainboard.flat().filter((x) => x !== '#').length

  return pathLoopLength === totalValidFieldsLength
}

function getOptions(mainboard: string[][], row: number, col: number) {
  const up = mainboard[row - 1]?.[col] ?? '#'
  const down = mainboard[row + 1]?.[col] ?? '#'
  const left = mainboard[row]?.[col - 1] ?? '#'
  const right = mainboard[row]?.[col + 1] ?? '#'

  const connectUp = ['|', 'F', '7'].includes(up)
  const connectDown = ['|', 'J', 'L'].includes(down)
  const connectLeft = ['-', 'F', 'L'].includes(left)
  const connectRight = ['-', 'J', '7'].includes(right)

  let options = ['|', '-', 'F', '7', 'L', 'J']

  if (connectUp) options = options.filter((x) => ['|', 'J', 'L'].includes(x))
  if (connectDown) options = options.filter((x) => ['|', 'F', '7'].includes(x))
  if (connectLeft) options = options.filter((x) => ['-', 'J', '7'].includes(x))
  if (connectRight) options = options.filter((x) => ['-', 'F', 'L'].includes(x))

  if (!connectUp && up !== '.') options = options.filter((x) => ['-', 'F', '7'].includes(x))
  if (!connectDown && down !== '.') options = options.filter((x) => ['-', 'J', 'L'].includes(x))
  if (!connectLeft && left !== '.') options = options.filter((x) => ['|', 'F', 'L'].includes(x))
  if (!connectRight && right !== '.') options = options.filter((x) => ['|', 'J', '7'].includes(x))

  return options
}

function p1(input: string[][]) {
  return calculateCost(prepareMainboard(input))
}

function p2(input: string[][]) {
  const preparedMainboard = prepareMainboard(input)
  const totalValidFieldsLength = preparedMainboard.flat().filter((x) => x !== '#').length

  const walk = (mainboard: string[][], depth = 0): boolean => {
    if (!mainboard.some((row) => row.includes('.'))) {
      return isCorrectSolution(mainboard)
    }

    const [row, col] = mainboard
      .map((row, i) => row.map((val, j) => (val === '.' ? ([i, j] as const) : null)).filter(Boolean))
      .flat()
      .at(0)!

    for (const option of getOptions(mainboard, row, col)) {
      mainboard[row]![col]! = option

      const length = loopLength(mainboard, [row, col])

      if (length === null || length === totalValidFieldsLength) {
        if (walk(mainboard, depth + 1)) return true
      }

      mainboard[row]![col]! = '.'
    }

    return false
  }

  walk(preparedMainboard)

  return calculateCost(preparedMainboard)
}

// const text = `
// ...#..
// ......
// F...F.
// L..7..
// ......
// ...#..
// `

// const text = `
// ..........
// .|.F..|...
// ..|....-..
// ...L.F-..J
// L...#...-.
// .....-...|
// ..7#L..|..
// |.........
// ..||..-.-.
// ..........
// `

const text = readFileSync('./input.txt', 'utf8')
const input = text
  .trim()
  .split('\n')
  .map((l) => l.split(''))

console.log({ p1: p1(input), p2: p2(input) })
