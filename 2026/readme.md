```ts
import { readFileSync } from 'node:fs'

function p1(input: string) {}

function p2(input: string) {}

// const text = readFileSync('input.txt', 'utf8')
const text = ''

const input = text.trim()

console.log({ p1: p1(input), p2: p2(input) })
```
