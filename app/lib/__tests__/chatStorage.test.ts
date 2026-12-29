import { beforeEach, describe, expect, it } from 'vitest'
import {
  createSession,
  loadDeletedIds,
  loadSessions,
  markDeleted,
  mergeSessions,
  saveSessions,
  titleFromContent,
} from '../chatStorage'
import type { ChatSession } from '../types'

const STORAGE_KEY = 'chat-app:sessions'

describe('createSession', () => {
  it('creates an empty session with a title and timestamps', () => {
    const session = createSession()
    expect(session.title).toBe('New chat')
    expect(session.messages).toEqual([])
    expect(session.id).toBeTruthy()
    expect(session.createdAt).toBe(session.updatedAt)
  })

  it('generates unique ids across calls', () => {
    const a = createSession()
    const b = createSession()
    expect(a.id).not.toBe(b.id)
  })
})

describe('titleFromContent', () => {
  it('trims and collapses whitespace', () => {
    expect(titleFromContent('  hello   world  ')).toBe('hello world')
  })

  it('leaves short content untouched', () => {
    expect(titleFromContent('short title')).toBe('short title')
  })

  it('truncates content over 40 characters with an ellipsis', () => {
    const long = 'a'.repeat(50)
    const result = titleFromContent(long)
    expect(result).toBe(`${'a'.repeat(40)}…`)
  })
})

describe('saveSessions / loadSessions', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('round-trips sessions through localStorage', () => {
    const session = createSession()
    saveSessions([session])
    expect(loadSessions()).toEqual([session])
  })

  it('returns an empty array when nothing is stored', () => {
    expect(loadSessions()).toEqual([])
  })

  it('returns an empty array for corrupted JSON instead of throwing', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not valid json')
    expect(loadSessions()).toEqual([])
  })

  it('returns an empty array when the stored value is not an array', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ not: 'an array' }))
    expect(loadSessions()).toEqual([])
  })

  it('overwrites previously saved sessions', () => {
    const first: ChatSession = createSession()
    const second: ChatSession = createSession()
    saveSessions([first])
    saveSessions([second])
    expect(loadSessions()).toEqual([second])
  })
})

describe('damaged data', () => {
  it('skips broken entries and keeps the good ones', () => {
    const good = { ...createSession(), messages: [{ role: 'user' as const, content: 'hi' }] }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([null, 5, { id: 'x' }, good]))
    expect(loadSessions()).toEqual([good])
  })

  it('drops empty messages and broken branches', () => {
    const messages = [
      { role: 'user', content: 'q', branches: [[], null], activeBranch: 0 },
      { role: 'assistant', content: '' },
    ]
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([{ ...createSession(), messages }]))
    expect(loadSessions()[0].messages).toEqual([{ role: 'user', content: 'q' }])
  })

  it('keeps valid branches', () => {
    const branches = [[{ role: 'user' as const, content: 'old' }], [{ role: 'user' as const, content: 'new' }]]
    const session = { ...createSession(), messages: [{ role: 'user' as const, content: 'new', branches, activeBranch: 1 }] }
    saveSessions([session])
    expect(loadSessions()).toEqual([session])
  })
})

describe('mergeSessions', () => {
  const at = (id: string, createdAt: number, updatedAt: number, title = id): ChatSession => ({
    id, title, messages: [], createdAt, updatedAt,
  })

  it('keeps chats from both sides, newest first', () => {
    expect(mergeSessions([at('a', 1, 1)], [at('b', 2, 2)]).map((s) => s.id)).toEqual(['b', 'a'])
  })

  it('uses the most recently updated copy, and the preferred one on a tie', () => {
    expect(mergeSessions([at('a', 1, 1, 'old')], [at('a', 1, 2, 'new')])[0].title).toBe('new')
    expect(mergeSessions([at('a', 1, 1, 'mine')], [at('a', 1, 1, 'theirs')])[0].title).toBe('mine')
  })

  it('gives the same order from either side, so tabs do not overwrite each other forever', () => {
    const [a, b] = [at('a', 1, 1), at('b', 1, 1)]
    expect(mergeSessions([a], [b])).toEqual(mergeSessions([b], [a]))
  })
})

describe('markDeleted', () => {
  it('remembers deleted ids', () => {
    markDeleted('a')
    markDeleted('b')
    expect([...loadDeletedIds()]).toEqual(expect.arrayContaining(['a', 'b']))
  })
})
