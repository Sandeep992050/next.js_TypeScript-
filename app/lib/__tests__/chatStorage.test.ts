import { beforeEach, describe, expect, it } from 'vitest'
import { createSession, loadSessions, saveSessions, titleFromContent } from '../chatStorage'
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
