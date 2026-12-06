import { readFileSync } from 'node:fs'

type LightConnectionsMap = Record<string, string[]>

function expandConnections(input: string[]) {
  return input
    .flatMap((line) => {
      const [start, connections] = line.split('-')
      return connections!.split(',').flatMap((c) => [[start!, c] as const, [c, start!] as const])
    })
    .reduce<LightConnectionsMap>((acc, [from, to]) => {
      acc[from] = [...(acc[from] ?? []), to]
      return acc
    }, {})
}

function peel(lightsMap: LightConnectionsMap) {
  let lights = Object.entries(lightsMap)

  const cornerLights = lights.filter(([, c]) => c.length === 2).map(([l]) => l)
  const edgeLights = lights.filter(([, c]) => c.length === 3).map(([l]) => l)

  let border: string[] = [cornerLights[0]!]

  while (true) {
    const cur = border.at(-1)!

    const nextConnection = lightsMap[cur]! //
      .filter((l) => [...edgeLights, ...cornerLights].includes(l) && !border.includes(l))[0]

    if (!nextConnection) break
    border.push(nextConnection)
  }

  const cornerIndices = cornerLights //
    .map((l) => border.indexOf(l))
    .toSorted((a, b) => a - b)

  const edges = [
    //
    border.slice(cornerIndices[0], cornerIndices[1]),
    border.slice(cornerIndices[1], cornerIndices[2]),
    border.slice(cornerIndices[2], cornerIndices[3]),
    border.slice(cornerIndices[3]),
  ]

  return edges
}

function filterLightMap(lightsMap: LightConnectionsMap, remove: string[]) {
  return Object.fromEntries(
    Object.entries(lightsMap)
      .filter(([l]) => !remove.includes(l))
      .map<[string, string[]]>(([l, c]) => [l, c.filter((l) => !remove.includes(l))]),
  )
}

function makeGrid(initLighstMap: LightConnectionsMap) {
  let lightsMap = initLighstMap

  const outerEdges = peel(lightsMap)
  lightsMap = filterLightMap(lightsMap, outerEdges.flat())

  const size = outerEdges[0]!.length + 1

  const layers = [outerEdges]
  for (let i = 0; i < (size - 1) / 2 - 1; i++) {
    peel(lightsMap)

    const edges = peel(lightsMap)
    lightsMap = filterLightMap(lightsMap, edges.flat())
    layers.push(edges)
  }

  const centreLight = Object.entries(lightsMap)[0]![0]!
  const grid = new Array<string[]>(size).fill([]).map(() => new Array<string>(size))

  for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
    let layer = layers[layerIndex]!

    if (layerIndex > 0) {
      const previousLayer = layers[layerIndex - 1]!
      const sideLength = layer[0]!.length

      const border = layer.flat()
      const reversed = [border[0]!, ...border.slice(1).toReversed()]
      const flipped = layer.map((_, i) => reversed.slice(i * sideLength, (i + 1) * sideLength))

      const candidates = [layer, flipped].flatMap((sides) => sides.map((_, i) => [...sides.slice(i), ...sides.slice(0, i)]))

      const aligned = candidates.find((candidate) => candidate[0]!.every((id, i) => initLighstMap[id]!.includes(previousLayer[0]![i + 1]!)))

      if (!aligned) throw new Error(`Cannot align layer ${layerIndex}`)

      layer = aligned
      layers[layerIndex] = layer
    }

    grid[layerIndex]!.splice(layerIndex, layer[0]!.length, ...layer[0]!)
    layer[1]!.forEach((id, i) => (grid[layerIndex + i]![size - layerIndex - 1] = id))
    grid[size - layerIndex - 1]!.splice(layerIndex + 1, layer[2]!.length, ...layer[2]!.toReversed())
    layer[3]!.forEach((id, i) => (grid[size - layerIndex - i - 1]![layerIndex] = id))
  }

  const centre = (size - 1) / 2
  grid[centre]![centre] = centreLight

  return grid
}

function rotate<T>(grid: T[][]): T[][] {
  return (grid[0] ?? []).map((_, col) => grid.map((row) => row[col]!).toReversed())
}

function orientations<T>(grid: T[][]): T[][][] {
  return Array.from({ length: 4 }).flatMap(() => {
    const variants = [grid, grid.map((row) => row.toReversed())]
    grid = rotate(grid)
    return variants
  })
}

function p1(input: string[]) {
  const lightsMap = expandConnections(input)
  const grid = makeGrid(lightsMap)

  const centre = (grid.length - 1) / 2

  return grid[centre]![centre]!
}

function p2(input: string[]) {
  const lightsMap = expandConnections(input)
  const grid = makeGrid(lightsMap)
  const size = grid.length

  const findGridCoord = (grid: string[][], id: string) => {
    const idx = grid.flat().indexOf(id)
    return [Math.floor(idx / size), idx % size] as const
  }

  const findCoord = (grid: string[][], id: string) => {
    const gridRef = findGridCoord(grid, '1')
    const gridOffset = [gridRef[0] - 47, gridRef[1] - 30] as const

    const gridCoord = findGridCoord(grid, id)
    return [gridCoord[0] - gridOffset[0], gridCoord[1] - gridOffset[1]] as const
  }

  const validGrid = orientations(grid).filter((grid) => {
    return (
      findCoord(grid, '1')[0] === 47 &&
      findCoord(grid, '1')[1] === 30 &&
      findCoord(grid, '2')[0] === 29 &&
      findCoord(grid, '2')[1] === 59 &&
      findCoord(grid, '3')[0] === 56 &&
      findCoord(grid, '3')[1] === 35
    )
  })[0]!

  return findCoord(validGrid, '2026')
}

const text = readFileSync('input.txt', 'utf8')
const input = text.trim().split('\n')

console.log({ p1: p1(input), p2: p2(input) })
