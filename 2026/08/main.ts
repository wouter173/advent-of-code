function p1(input: string) {
  const [seed, startRaw, lengthRaw] = input
    .trim()
    .split('\n')
    .map((line) => line.split(': ')[1])
  const start = parseInt(startRaw!)
  const length = parseInt(lengthRaw!)

  let out = seed!.split('')
  let i = 0

  while (out.length <= start + length) {
    out = [...out, ...out.slice(i, i + i + 1).toReversed()]
    i += 1
  }

  return out.slice(start - 1, start + length - 1).join('')
}

function lengthAtStep(n: bigint, seedLength: bigint) {
  return seedLength + (n * (n + 1n)) / 2n
}

function stepForPosition(position: bigint, seedLength: bigint): bigint {
  if (position <= seedLength) return 0n

  let step = BigInt(Math.floor(Math.sqrt(2 * Number(position - seedLength))))

  while (lengthAtStep(step, seedLength) < position) step += 1n
  while (lengthAtStep(step - 1n, seedLength) >= position) step -= 1n

  return step
}

function finalIndex(position: bigint, seedLength: bigint) {
  while (position > seedLength) {
    const step = stepForPosition(position, seedLength)
    const offset = position - lengthAtStep(step - 1n, seedLength)

    position = 2n * step - offset
  }

  return Number(position - 1n)
}

function p2(input: string) {
  const [seed, startRaw, lengthRaw] = input
    .trim()
    .split('\n')
    .map((line) => line.split(': ')[1])
  const start = parseInt(startRaw!)
  const length = parseInt(lengthRaw!)

  return new Array<number>(length)
    .fill(0)
    .map((_, i) => seed?.at(finalIndex(BigInt(start + i) + 100000000000000n, BigInt(seed!.length))))
    .join('')
}

// const input = `
// Seed: abcde
// Password start: 60
// Password length: 8
// `

const input = `
Seed: rdjqmwtp
Password start: 1672
Password length: 16
`

console.log({ p1: p1(input), p2: p2(input) })
