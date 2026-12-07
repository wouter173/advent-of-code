import { readFileSync } from 'node:fs'
import { init } from 'z3-solver'

function parseInstructions(input: string[]) {
  return input.map((line) => {
    const splitted = line.split(' ')

    if (splitted[2] === 'at') {
      const coords = splitted[3]!.split(',')
      return { identifier: splitted[0]!, type: 'at', at: [parseInt(coords[0]!), parseInt(coords[1]!)] } as const
    } else if (splitted[3] === 'from') {
      const coords = splitted[2]!.split(',')
      return { identifier: splitted[0]!, type: 'from', from: splitted[4]!, offset: [parseInt(coords[0]!), parseInt(coords[1]!)] } as const
    } else {
      return { identifier: splitted[0]!, type: 'between', between: [splitted[3]!, splitted[5]!] } as const
    }
  })
}

function p1(input: string[]) {
  const instructions = parseInstructions(input)

  const walk = (identifier: string): Readonly<[number, number]> => {
    const instruction = instructions.find((x) => x.identifier === identifier)
    if (!instruction) throw new Error(`no instruction found for ${identifier}`)

    if (instruction?.type === 'at') {
      return instruction.at
    } else if (instruction?.type === 'from') {
      const base = walk(instruction.from)
      return [base[0] + instruction.offset[0], base[1] + instruction.offset[1]]
    } else {
      const between0 = walk(instruction.between[0])
      const between1 = walk(instruction.between[1])

      return [(between0[0] + between1[0]) / 2, (between0[1] + between1[1]) / 2]
    }
  }

  return walk('SHOVEL')
}

async function p2(input: string[]) {
  const instructions = parseInstructions(input)

  const { Context } = await init()
  const { Solver, Real, isRealVal } = new Context('main')

  const solver = new Solver()

  const coord = (id: string, axis: string) => Real.const(`${id}_${axis}`)

  for (const instruction of instructions) {
    if (instruction.type === 'at') {
      solver.add(coord(instruction.identifier, 'x').eq(instruction.at[0]))
      solver.add(coord(instruction.identifier, 'y').eq(instruction.at[1]))
    } else if (instruction.type === 'from') {
      solver.add(coord(instruction.identifier, 'x').eq(coord(instruction.from, 'x').add(instruction.offset[0])))
      solver.add(coord(instruction.identifier, 'y').eq(coord(instruction.from, 'y').add(instruction.offset[1])))
    } else {
      const [a, b] = instruction.between

      solver.add(coord(instruction.identifier, 'x').eq(coord(a, 'x').add(coord(b, 'x')).div(2)))
      solver.add(coord(instruction.identifier, 'y').eq(coord(a, 'y').add(coord(b, 'y')).div(2)))
    }
  }

  if ((await solver.check()) === 'sat') {
    const x = solver.model().eval(Real.const('X_x'))
    const y = solver.model().eval(Real.const('X_y'))

    if (isRealVal(x) && isRealVal(y)) {
      return [x.asNumber(), y.asNumber()] as const
    }
  }

  return null
}

const text = readFileSync('input.txt', 'utf8')
// const text = `
// A is at 10606,13707
// B is +17,-161 from A
// C is -91,+60 from D
// E is at 10379,13888
// G is +0,-0 from H
// SHOVEL is between F and C
// F is at 9960,13817
// D is between E and B
// `

const input = text.trim().split('\n')

console.log({ p1: p1(input), p2: await p2(input) })
