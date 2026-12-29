import { describe, expect, it } from 'vitest'
import { stripMarkdown } from '../markdown'

describe('stripMarkdown', () => {
  it('leaves fenced code exactly as written', () => {
    const code = 'const x = a * b * c || d\n\n\n\n# not a heading\n- 1\n| a |'
    expect(stripMarkdown(`Look:\n\n\`\`\`js\n${code}\n\`\`\`\n\nDone`)).toBe(`Look:\n\n${code}\n\nDone`)
  })

  it('keeps code from an unfinished block', () => {
    expect(stripMarkdown('```js\na * b * c')).toBe('a * b * c')
  })

  it('leaves inline code as written', () => {
    expect(stripMarkdown('Run `a * b * c` - **now**')).toBe('Run a * b * c - now')
  })

  it('keeps numbers in ordered lists', () => {
    expect(stripMarkdown('1. first\n2. second')).toBe('1. first\n2. second')
  })

  it('keeps list nesting and turns bullets into dots', () => {
    expect(stripMarkdown('- a\n  - b')).toBe('• a\n  • b')
  })

  it('strips headings, emphasis, links and quotes', () => {
    expect(stripMarkdown('# Hi\n\n> **bold** and *it* and ~~old~~ [site](https://x.y)')).toBe('Hi\n\nbold and it and old site')
  })

  it('does not treat maths as emphasis', () => {
    expect(stripMarkdown('2 * 3 * 4')).toBe('2 * 3 * 4')
  })

  it('makes tables readable', () => {
    expect(stripMarkdown('| a | b |\n|---|---|\n| 1 | 2 |')).toBe('a | b\n1 | 2')
  })
})
