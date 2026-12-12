import { readFileSync } from 'node:fs'

type Room = { id: string; recursive: string[][]; mundane: string[][] }
type Edge = { from: string; to: string; weight: number }
type Position = { row: number; col: number }

type Side = 'top' | 'bottom' | 'left' | 'right'
type BoundaryDoor = { node: string; offset: number }
type Summary = { span: number; edges: Edge[]; doors: Record<Side, BoundaryDoor[]> }

const sides: Side[] = ['top', 'bottom', 'left', 'right'] as const

function parseRooms(input: string) {
  return input
    .trim()
    .split('\n\n\n')
    .map<Room>((room) => {
      const [nameRaw, recursiveRaw, mundaneRaw] = room.split('\n\n')

      const id = nameRaw!.split('"').at(1)!

      const recursive = recursiveRaw!.split('\n').map((line) => line.split(''))
      const mundane = mundaneRaw!.split('\n').map((line) => line.split(''))

      return { id, recursive, mundane }
    })
}

function bfs(grid: string[][], start: Position) {
  const size = grid.length

  const distances = Array.from({ length: size }, () => Array<number | null>(size).fill(null))
  const queue = [start]

  distances[start.row]![start.col] = 0

  for (let head = 0; head < queue.length; head++) {
    const { row, col } = queue[head]!
    const neighbours = [
      { row: 0, col: -1 },
      { row: 1, col: 0 },
      { row: 0, col: 1 },
      { row: -1, col: 0 },
    ]

    for (const offset of neighbours) {
      const newRow = row + offset.row
      const newCol = col + offset.col

      if (newRow < 0 || newRow >= size || newCol < 0 || newCol >= size) continue
      if (grid[newRow]![newCol] !== '.') continue
      if (distances[newRow]![newCol] !== null) continue

      distances[newRow]![newCol] = distances[row]![col]! + 1
      queue.push({ row: newRow, col: newCol })
    }
  }

  return distances
}

function createMundaneGraph(mundane: string[][]) {
  const size = mundane.length - 1
  const centre = size / 2

  const doors = [
    { name: 'top', row: 0, col: centre },
    { name: 'left', row: centre, col: 0 },
    { name: 'right', row: centre, col: size },
    { name: 'bottom', row: size, col: centre },
  ]

  const edges: Edge[] = []

  for (const entrance of doors) {
    const distances = bfs(mundane, entrance)

    for (const exit of doors.filter((door) => door.name !== entrance.name)) {
      const distance = distances[exit.row]![exit.col]!
      if (distance == null) continue

      edges.push({ from: entrance.name, to: exit.name, weight: distance })
    }
  }

  return edges
}

function dijkstra(edges: Edge[], starts: string[]): Map<string, number> {
  const neighbours = new Map<string, Edge[]>()

  for (const edge of edges) {
    if (!neighbours.has(edge.from)) neighbours.set(edge.from, [])
    neighbours.get(edge.from)!.push(edge)
  }

  const distances = new Map<string, number>()
  const queue: { node: string; distance: number }[] = []

  for (const node of starts) {
    distances.set(node, 0)
    queue.push({ node, distance: 0 })
  }

  while (queue.length > 0) {
    queue.sort((a, b) => a.distance - b.distance)
    const { node, distance } = queue.shift()!

    if (distance !== distances.get(node)) continue

    for (const edge of neighbours.get(node) ?? []) {
      const candidate = distance + edge.weight
      const previous = distances.get(edge.to)

      if (previous === undefined || candidate < previous) {
        distances.set(edge.to, candidate)
        queue.push({ node: edge.to, distance: candidate })
      }
    }
  }

  return distances
}

function collapseGraph(graph: Summary): Summary {
  const boundary = sides.flatMap((side) => graph.doors[side])
  const edges: Edge[] = []
  const active = new Set<string>()

  for (const from of boundary) {
    const distances = dijkstra(graph.edges, [from.node])

    for (const to of boundary) {
      if (from.node === to.node) continue

      const weight = distances.get(to.node)
      if (weight === undefined) continue

      edges.push({ from: from.node, to: to.node, weight })
      active.add(from.node)
      active.add(to.node)
    }
  }

  return {
    span: graph.span,
    edges,
    doors: {
      top: graph.doors.top.filter((door) => active.has(door.node)),
      bottom: graph.doors.bottom.filter((door) => active.has(door.node)),
      left: graph.doors.left.filter((door) => active.has(door.node)),
      right: graph.doors.right.filter((door) => active.has(door.node)),
    },
  }
}

function buildNextLevel(layout: string[][], previous: Map<string, Summary>): Summary {
  const count = layout.length
  const childSpan = previous.get(layout[0]![0]!)!.span

  // Give every child instance unique node IDs.
  const children = layout.map((row, r) =>
    row.map((type, c): Summary => {
      const child = previous.get(type)!
      const prefix = (node: string) => `${r},${c}|${node}`

      const renameDoors = (side: Side) =>
        child.doors[side].map((door) => ({
          node: prefix(door.node),
          offset: door.offset,
        }))

      return {
        span: child.span,
        edges: child.edges.map((edge) => ({
          from: prefix(edge.from),
          to: prefix(edge.to),
          weight: edge.weight,
        })),
        doors: {
          top: renameDoors('top'),
          bottom: renameDoors('bottom'),
          left: renameDoors('left'),
          right: renameDoors('right'),
        },
      }
    }),
  )

  const edges = children.flatMap((row) => row.flatMap((child) => child.edges))

  const connect = (a: BoundaryDoor[], b: BoundaryDoor[]) => {
    const matching = new Map(b.map((door) => [door.offset, door.node]))

    for (const door of a) {
      const other = matching.get(door.offset)
      if (other === undefined) continue

      edges.push({ from: door.node, to: other, weight: 1 })
      edges.push({ from: other, to: door.node, weight: 1 })
    }
  }

  const doors: Summary['doors'] = {
    top: [],
    bottom: [],
    left: [],
    right: [],
  }

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      const child = children[row]![col]!

      if (col + 1 < count) {
        connect(child.doors.right, children[row]![col + 1]!.doors.left)
      }

      if (row + 1 < count) {
        connect(child.doors.bottom, children[row + 1]![col]!.doors.top)
      }

      const keepSide = (side: Side, position: number) => {
        for (const door of child.doors[side]) {
          doors[side].push({ node: door.node, offset: position * childSpan + door.offset })
        }
      }

      if (row === 0) keepSide('top', col)
      if (row === count - 1) keepSide('bottom', col)
      if (col === 0) keepSide('left', row)
      if (col === count - 1) keepSide('right', row)
    }
  }

  return collapseGraph({ span: count * childSpan, edges, doors })
}

function p1(input: string) {
  const rooms = parseRooms(input).map((room) => ({ ...room, graphs: { mundane: createMundaneGraph(room.mundane) } }))

  let previous = new Map<string, Summary>()

  for (const room of rooms) {
    previous.set(
      room.id,
      collapseGraph({
        span: 1,
        edges: room.graphs.mundane,
        doors: {
          top: [{ node: 'top', offset: 0 }],
          bottom: [{ node: 'bottom', offset: 0 }],
          left: [{ node: 'left', offset: 0 }],
          right: [{ node: 'right', offset: 0 }],
        },
      }),
    )
  }

  for (let depth = 1; depth <= 9; depth++) {
    const current = new Map<string, Summary>()

    for (const room of rooms) {
      current.set(room.id, buildNextLevel(room.recursive, previous))
    }

    previous = current
  }

  const result = previous.get('T')!

  const distances = dijkstra(
    result.edges,
    result.doors.left.map((door) => door.node),
  )

  let shortest: number | null = null

  for (const door of result.doors.right) {
    const distance = distances.get(door.node)
    if (distance === undefined) continue

    if (shortest === null || distance < shortest) {
      shortest = distance
    }
  }

  return shortest
}

const text = readFileSync('input.txt', 'utf8')
// const text = `
// Room "T":

// 92tt9
// 2929t
// TTt2T
// ttt29
// 99t9t

// ##.##
// ##..#
// ..#..
// #...#
// ##.##

// Room "t":

// t9tt9
// 9t2tt
// t9t9t
// tt22t
// 9tt29

// ##.##
// ##..#
// ..#..
// #..##
// ##.##

// Room "9":

// 92229
// ttt9t
// t2ttt
// t9t29
// 9tt9t

// ##.##
// ###.#
// ..#..
// #.###
// ##.##

// Room "2":

// 92299
// 222t2
// 222t2
// 9t222
// 29229

// ##.##
// #..##
// ..#..
// ##..#
// ##.##
// `

const input = text

console.log({ p1: p1(input) })
