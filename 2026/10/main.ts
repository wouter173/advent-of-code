import { readFileSync } from 'node:fs'

type Position = { row: number; col: number }

const directions = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const

function bfs(grid: string[][], shelter: Position): Map<string, number> {
  const queue = [{ ...shelter, depth: 0 }]
  const distances = new Map<string, number>([[`${shelter.row}.${shelter.col}`, 0]])

  for (let head = 0; head < queue.length; head++) {
    const { row, col, depth } = queue[head]!

    for (const [dr, dc] of directions) {
      const nextRow = row + dr
      const nextCol = col + dc
      const tile = grid[nextRow]?.[nextCol]
      const key = `${nextRow}.${nextCol}`

      if (tile === undefined || tile === '#' || distances.has(key)) {
        continue
      }

      distances.set(key, depth + 1)
      queue.push({ row: nextRow, col: nextCol, depth: depth + 1 })
    }
  }

  return distances
}

function aStar(
  start: Position[],
  key: (state: Position[]) => string,
  isGoal: (state: Position[]) => boolean,
  neighbors: (state: Position[]) => Iterable<Position[]>,
  heuristic: (state: Position[]) => number,
): number | null {
  const open = [{ state: start, cost: 0, priority: heuristic(start) }]
  const bestCost = new Map<string, number>([[key(start), 0]])

  while (open.length > 0) {
    let bestIndex = 0

    for (let i = 1; i < open.length; i++) {
      if (open[i]!.priority < open[bestIndex]!.priority) bestIndex = i
    }

    const current = open.splice(bestIndex, 1)[0]!
    const currentKey = key(current.state)

    if (current.cost !== bestCost.get(currentKey)) continue
    if (isGoal(current.state)) return current.cost

    for (const next of neighbors(current.state)) {
      const nextKey = key(next)
      const nextCost = current.cost + 1

      if (nextCost >= (bestCost.get(nextKey) ?? Infinity)) continue

      bestCost.set(nextKey, nextCost)
      open.push({ state: next, cost: nextCost, priority: nextCost + heuristic(next) })
    }
  }

  return null
}

function parseRegion(input: string[]) {
  return input.map((groupInput) => {
    const rawGroup = groupInput.split('\n')

    const walls: number[] = []
    for (let i = 0; i < rawGroup[0]!.length; i++) {
      const isWall = rawGroup.map((x) => x[i]).filter((x) => x === '#').length === rawGroup.length
      if (isWall) walls.push(i)
    }

    const grids: string[][][] = []
    for (let i = 1; i < walls.length; i++) {
      const leftBound = walls[i - 1]!
      const rightBound = walls[i]!
      grids.push(rawGroup.map((line) => line.slice(leftBound, rightBound + 1).split('')))
    }

    return grids
  })
}

function findInGrid(grid: string[][], char: string) {
  const row = grid.findIndex((row) => row.includes(char))!
  const col = grid[row]?.findIndex((val) => val === char)!

  return { row, col }
}

function p1(input: string[]) {
  return parseRegion(input)
    .map((group) =>
      group.reduce((acc, cur) => {
        const robot = findInGrid(cur, '@')
        return acc + bfs(cur, findInGrid(cur, 'S'))!.get(`${robot.row}.${robot.col}`)!
      }, 0),
    )
    .reduce((acc, cur) => acc * cur)
}

function p2(input: string[]) {
  return parseRegion(input)
    .map((group) => {
      const distanceMaps = group.map((grid) => bfs(grid, findInGrid(grid, 'S'))!)
      const robots = group.map((grid) => findInGrid(grid, '@'))

      const result = aStar(
        robots,
        (state) => state.map((p) => `${p.row}.${p.col}`).join('|'),
        (state) => state.every((p, i) => group[i]![p.row]![p.col] === 'S'),
        (state) =>
          directions.map(([dr, dc]) =>
            state.map((p, i) => {
              const row = p.row + dr
              const col = p.col + dc
              const tile = group[i]![row]?.[col]

              return tile === undefined || tile === '#' ? p : { row, col }
            }),
          ),

        (state) => Math.max(...state.map((p, i) => distanceMaps[i]!.get(`${p.row}.${p.col}`)!)),
      )

      console.log(result)

      return result!
    })
    .reduce((acc, cur) => acc * cur)
}

const text = readFileSync('input.txt', 'utf8')
// const text = `
// ###################
// #@#...#@....#@....#
// #.#.#.#.###.#.#####
// #...#.#.#.#.#.#...#
// #.#####.#.#.#.#.#.#
// #....S#...#S#...#S#
// ###################

// #########################
// #@..#.#@....#@..#.#@....#
// #.###.#.#####.#.#.#####.#
// #.....#.#...#.#.#.#.#...#
// #####.#.#.###.###.#.#.###
// #....S#....S#....S#....S#
// #########################

// #########################
// #@..#...#@....#.#@......#
// #.#.#.#.#.#####.#.#.#####
// #.#...#.#.#.....#.#.....#
// #.#######.#.###.#.#####.#
// #...#...#.#...#.#.#...#.#
// #.#.#.###.###.#.#.###.#.#
// #.#....S#.....#S#...#..S#
// #########################
// `

const input = text.trim().split('\n\n')

console.log({ p1: p1(input), p2: p2(input) })
