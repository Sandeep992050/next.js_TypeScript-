'use client'

import { useCallback, useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import Sidebar from './Sidebar'
import type { ChatMessage, ChatSession } from '../lib/types'
import {
  DEFAULT_TITLE,
  DELETED_KEY,
  STORAGE_KEY,
  createSession,
  loadDeletedIds,
  loadSessions,
  markDeleted,
  mergeSessions,
  saveSessions,
  titleFromContent,
} from '../lib/chatStorage'
import { buildRequestMessages } from '../lib/chatHistory'
import { MAX_MESSAGE_CHARS } from '../lib/limits'
import { stripMarkdown } from '../lib/markdown'
import { logger } from '../lib/logger'

const EMPTY_MESSAGES: ChatMessage[] = []

// Frozen branch snapshots store plain messages — strip any branch metadata
// so old branches-of-branches don't nest inside each other.
function stripBranchMeta(msgs: ChatMessage[]): ChatMessage[] {
  return msgs.map(({ role, content, error }) => (error ? { role, content, error } : { role, content }))
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}

function ArrowDownIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <polyline points="19 12 12 19 5 12" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3.4 20.6 22 12 3.4 3.4 3 10l13 2-13 2z" />
    </svg>
  )
}

function ChevronLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

function UserAvatar() {
  return (
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">
      You
    </div>
  )
}

function AssistantAvatar() {
  return (
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 text-white text-xs font-semibold flex items-center justify-center">
      AI
    </div>
  )
}

const SUGGESTIONS = [
  'Explain a complex topic simply',
  'Write and debug some code',
  'Draft an email for me',
  'Brainstorm ideas for a project',
]

function AssistantMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      components={{
        h1: ({ children }) => (
          <h1 className="text-xl font-bold mt-4 mb-2 text-gray-900 dark:text-white border-b border-gray-200 dark:border-zinc-600 pb-1">
            {children}
          </h1>
        ),
        h2: ({ children }) => (
          <h2 className="text-lg font-semibold mt-4 mb-2 text-gray-900 dark:text-white">
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3 className="text-base font-semibold mt-3 mb-1 text-gray-800 dark:text-zinc-100">
            {children}
          </h3>
        ),
        p: ({ children }) => (
          <p className="mb-3 last:mb-0 leading-relaxed text-gray-800 dark:text-zinc-200">
            {children}
          </p>
        ),
        ul: ({ children }) => (
          <ul className="mb-3 ml-4 space-y-1 list-disc list-outside text-gray-800 dark:text-zinc-200">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="mb-3 ml-4 space-y-1 list-decimal list-outside text-gray-800 dark:text-zinc-200">
            {children}
          </ol>
        ),
        li: ({ children }) => (
          <li className="leading-relaxed pl-1">{children}</li>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-gray-900 dark:text-white">{children}</strong>
        ),
        em: ({ children }) => (
          <em className="italic text-gray-700 dark:text-zinc-300">{children}</em>
        ),
        code: ({ className, children, ...props }) => {
          // Only block code keeps its line breaks; a block may have no language.
          const isBlock = className?.includes('language-') || String(children).includes('\n')
          if (isBlock) {
            return (
              <code className={`${className ?? 'hljs'} text-sm`} {...props}>
                {children}
              </code>
            )
          }
          return (
            <code className="bg-gray-100 dark:bg-zinc-700 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded text-sm font-mono">
              {children}
            </code>
          )
        },
        pre: ({ children }) => (
          <pre className="my-3 rounded-lg overflow-x-auto text-sm">{children}</pre>
        ),
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-blue-400 dark:border-blue-500 pl-4 my-3 italic text-gray-600 dark:text-zinc-400">
            {children}
          </blockquote>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto my-3">
            <table className="min-w-full border border-gray-200 dark:border-zinc-600 rounded-lg text-sm">
              {children}
            </table>
          </div>
        ),
        thead: ({ children }) => (
          <thead className="bg-gray-100 dark:bg-zinc-700">{children}</thead>
        ),
        th: ({ children }) => (
          <th className="px-3 py-2 text-left font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-zinc-600">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="px-3 py-2 text-gray-800 dark:text-zinc-200 border-b border-gray-100 dark:border-zinc-700">
            {children}
          </td>
        ),
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 underline">
            {children}
          </a>
        ),
        hr: () => <hr className="my-4 border-gray-200 dark:border-zinc-600" />,
      }}
    >
      {content}
    </ReactMarkdown>
  )
}

export default function ChatUI() {
  // ChatUI only ever mounts on the client (see page.tsx, ssr: false), so it's
  // safe to read localStorage synchronously in the initial state.
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const loaded = loadSessions()
    return loaded.length > 0 ? loaded : [createSession()]
  })
  const [activeId, setActiveId] = useState<string>(() => sessions[0].id)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showScrollButton, setShowScrollButton] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const streamTargetRef = useRef('')
  const revealedLenRef = useRef(0)
  const revealFrameRef = useRef<number | null>(null)
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sessionsRef = useRef(sessions)
  const stickToBottomRef = useRef(true)

  // Another tab may have saved chats since we last looked, so add ours to
  // what's stored rather than overwriting it.
  const persist = useCallback(() => {
    const deleted = loadDeletedIds()
    saveSessions(mergeSessions(sessionsRef.current, loadSessions()).filter((s) => !deleted.has(s.id)))
  }, [])

  useEffect(() => {
    sessionsRef.current = sessions
    const timeout = setTimeout(persist, 300)
    return () => clearTimeout(timeout)
  }, [sessions, persist])

  useEffect(() => {
    // Saves are delayed, so save right away if the page is closing.
    window.addEventListener('pagehide', persist)
    return () => window.removeEventListener('pagehide', persist)
  }, [persist])

  useEffect(() => {
    // Fires only for changes made by other tabs.
    const handleStorage = (e: StorageEvent) => {
      if ((e.key !== STORAGE_KEY && e.key !== DELETED_KEY) || e.newValue === null) return
      const stored = loadSessions()
      const deleted = loadDeletedIds()
      setSessions((prev) => {
        const merged = mergeSessions(stored, prev).filter((s) => !deleted.has(s.id))
        return merged.length > 0 ? merged : [createSession()]
      })
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  // Falls back to the newest chat if another tab deleted the open one.
  const activeSession = sessions.find((s) => s.id === activeId) ?? sessions[0]
  const messages = activeSession?.messages ?? EMPTY_MESSAGES

  useEffect(() => {
    // 'auto' (instant) — a 'smooth' scroll re-triggered on every streamed
    // token fights its own previous animation and looks like it's vibrating.
    // Skipped once the user scrolls up to read.
    if (stickToBottomRef.current) bottomRef.current?.scrollIntoView({ behavior: 'auto' })
  }, [messages, loading])

  useEffect(() => {
    return () => {
      clearTimeout(copiedTimerRef.current)
      if (revealFrameRef.current !== null) cancelAnimationFrame(revealFrameRef.current)
    }
  }, [])

  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return
    let lastTop = el.scrollTop
    const handleScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
      if (distanceFromBottom < 2) stickToBottomRef.current = true
      else if (el.scrollTop < lastTop) stickToBottomRef.current = false
      else if (distanceFromBottom < 40) stickToBottomRef.current = true
      lastTop = el.scrollTop
      setShowScrollButton(distanceFromBottom > 200)
    }
    el.addEventListener('scroll', handleScroll)
    return () => el.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [input])

  const updateSession = (id: string, updater: (s: ChatSession) => ChatSession) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? updater(s) : s)))
  }

  const openSession = (id: string) => {
    stickToBottomRef.current = true
    setActiveId(id)
    setInput('')
    setEditingIndex(null)
    setCopiedIndex(null)
  }

  const createNewChat = () => {
    if (loading) return
    const fresh = createSession()
    setSessions((prev) => [fresh, ...prev])
    openSession(fresh.id)
    setSidebarOpen(false)
  }

  const selectSession = (id: string) => {
    if (loading || id === activeSession?.id) return
    openSession(id)
  }

  const deleteSession = (id: string) => {
    if (loading) return
    markDeleted(id)
    const remaining = sessions.filter((s) => s.id !== id)
    if (remaining.length === 0) {
      const fresh = createSession()
      setSessions([fresh])
      openSession(fresh.id)
    } else {
      setSessions(remaining)
      if (id === activeSession?.id) openSession(remaining[0].id)
    }
  }

  const renameSession = (id: string, title: string) => {
    updateSession(id, (s) => ({ ...s, title, updatedAt: Date.now() }))
  }

  const copyToClipboard = async (text: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return
    }
    // navigator.clipboard requires a secure context (HTTPS or localhost) —
    // fall back to the legacy execCommand approach for plain-HTTP/LAN access.
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
  }

  const copyText = async (text: string, index: number, role: ChatMessage['role']) => {
    const plain = role === 'assistant' ? stripMarkdown(text) : text
    try {
      await copyToClipboard(plain)
      setCopiedIndex(index)
      clearTimeout(copiedTimerRef.current)
      copiedTimerRef.current = setTimeout(() => setCopiedIndex(null), 2000)
    } catch (err) {
      logger.warn('ui: copy to clipboard failed', { error: err instanceof Error ? err.message : String(err) })
    }
  }

  const startEdit = (index: number) => {
    if (loading) return
    setInput(messages[index].content)
    setEditingIndex(index)
    inputRef.current?.focus()
  }

  const cancelEdit = () => {
    setEditingIndex(null)
    setInput('')
  }

  const switchBranch = (index: number, direction: -1 | 1) => {
    if (loading || !activeSession) return
    const msg = messages[index]
    if (!msg.branches || msg.branches.length < 2) return

    const activeBranch = msg.activeBranch ?? 0
    const nextBranch = (activeBranch + direction + msg.branches.length) % msg.branches.length

    const branches = [...msg.branches]
    branches[activeBranch] = stripBranchMeta(messages.slice(index)) // save what's live before we swap away

    const nextTail = branches[nextBranch]
    const [nextHead, ...nextRest] = nextTail
    const newMessages: ChatMessage[] = [
      ...messages.slice(0, index),
      { ...nextHead, branches, activeBranch: nextBranch },
      ...nextRest,
    ]

    const sessionId = activeSession.id
    updateSession(sessionId, (s) => ({ ...s, messages: newMessages, updatedAt: Date.now() }))
  }

  const stopGenerating = () => {
    abortRef.current?.abort()
  }

  const sendMessage = async (overrideText?: string) => {
    const text = overrideText ?? input
    if (!text.trim() || text.length > MAX_MESSAGE_CHARS || loading || !activeSession) return

    const sessionId = activeSession.id
    // Another tab may have changed this chat, so check the message is still there.
    const edited = editingIndex !== null && messages[editingIndex]?.role === 'user' ? messages[editingIndex] : null
    const baseMessages = editingIndex !== null && edited ? messages.slice(0, editingIndex) : messages
    const isFirstMessage = baseMessages.length === 0
    stickToBottomRef.current = true

    let editedUserMessage: ChatMessage = { role: 'user', content: text }

    if (editingIndex !== null && edited) {
      // Editing doesn't discard the old question + its answer — it stashes
      // them as a branch so you can flip back, same as ChatGPT's edit UX.
      const oldTail = stripBranchMeta(messages.slice(editingIndex))
      const branches = edited.branches ? [...edited.branches] : [oldTail]
      const activeBranch = edited.activeBranch ?? 0
      branches[activeBranch] = oldTail // capture anything sent after the last edit here
      branches.push([{ role: 'user', content: text }])

      editedUserMessage = { role: 'user', content: text, branches, activeBranch: branches.length - 1 }
    }
    setEditingIndex(null)

    const newMessages: ChatMessage[] = [...baseMessages, editedUserMessage]

    updateSession(sessionId, (s) => ({
      ...s,
      messages: newMessages,
      // Keep a name the user chose themselves.
      title:
        isFirstMessage && (s.title === DEFAULT_TITLE || (edited && s.title === titleFromContent(edited.content)))
          ? titleFromContent(text)
          : s.title,
      updatedAt: Date.now(),
    }))
    setInput('')
    setLoading(true)

    const controller = new AbortController()
    abortRef.current = controller

    // Network chunks arrive in uneven bursts (a few tokens, then a big gap,
    // then a large chunk). Rendering each burst as soon as it lands makes
    // the bubble jump around. Instead we buffer incoming text in
    // streamTargetRef and reveal it at a steady, self-paced rate via
    // requestAnimationFrame, like a typewriter — smooth regardless of how
    // lumpy the underlying network delivery is.
    streamTargetRef.current = ''
    revealedLenRef.current = 0

    const showReply = (content: string) => {
      updateSession(sessionId, (s) => ({
        ...s,
        messages: [...newMessages, { role: 'assistant', content }],
        updatedAt: Date.now(),
      }))
    }

    const flushReveal = () => {
      if (revealFrameRef.current !== null) {
        cancelAnimationFrame(revealFrameRef.current)
        revealFrameRef.current = null
      }
      revealedLenRef.current = streamTargetRef.current.length
      showReply(streamTargetRef.current)
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: buildRequestMessages(newMessages) }),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? `Request failed (${res.status})`)
      }

      showReply('')

      let streamDone = false

      const revealDonePromise = new Promise<void>((resolve) => {
        const revealTick = () => {
          const target = streamTargetRef.current
          const current = revealedLenRef.current
          if (current < target.length) {
            const step = Math.max(1, Math.ceil((target.length - current) / 8))
            revealedLenRef.current = Math.min(target.length, current + step)
            showReply(target.slice(0, revealedLenRef.current))
          }
          if (!streamDone || revealedLenRef.current < streamTargetRef.current.length) {
            revealFrameRef.current = requestAnimationFrame(revealTick)
          } else {
            revealFrameRef.current = null
            resolve()
          }
        }
        revealFrameRef.current = requestAnimationFrame(revealTick)
      })

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let streamError: string | null = null
      let finished = false

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.trim()) continue
          const event = JSON.parse(line)
          if (event.type === 'delta') {
            streamTargetRef.current += event.content
          } else if (event.type === 'error') {
            streamError = event.message
          } else if (event.type === 'done') {
            finished = true
          }
        }
      }

      streamDone = true
      // Browsers pause animation frames in background tabs, which would leave
      // the reply unsaved until the user comes back.
      if (document.hidden) flushReveal()
      else await revealDonePromise

      if (streamError) throw new Error(streamError)
      if (!finished) throw new Error('The connection closed before the reply finished. Please try again.')
      if (!streamTargetRef.current.trim()) throw new Error('The model sent an empty reply. Please try again.')
    } catch (err) {
      flushReveal()
      // Drop the reply bubble if nothing arrived; an empty message would show
      // loading dots forever.
      const dropEmptyReply = (msgs: ChatMessage[]) =>
        msgs.at(-1)?.role === 'assistant' && !msgs.at(-1)?.content.trim() ? msgs.slice(0, -1) : msgs

      if (controller.signal.aborted) {
        // user stopped generation — keep whatever streamed in so far
        updateSession(sessionId, (s) => ({ ...s, messages: dropEmptyReply(s.messages) }))
      } else {
        const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
        updateSession(sessionId, (s) => ({
          ...s,
          messages: [...dropEmptyReply(s.messages), { role: 'assistant', content: `Error: ${message}`, error: true }],
          updatedAt: Date.now(),
        }))
      }
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  const tooLong = input.length > MAX_MESSAGE_CHARS

  return (
    <div className="flex h-dvh bg-gray-50 dark:bg-zinc-900 overscroll-none">
      <Sidebar
        sessions={sessions}
        activeId={activeSession?.id ?? activeId}
        isOpen={sidebarOpen}
        onSelect={selectSession}
        onCreate={createNewChat}
        onDelete={deleteSession}
        onRename={renameSession}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex flex-col flex-1 min-w-0">
        <header
          className="flex items-center gap-3 bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700 px-4 md:px-6 py-4"
          style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            title="Open sidebar"
            className="md:hidden text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-100 transition-colors"
          >
            <MenuIcon />
          </button>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white truncate">
            {activeSession?.title ?? 'Chat App'}
          </h1>
        </header>

        <div className="relative flex-1 min-h-0">
          <div ref={scrollContainerRef} data-testid="messages" className="h-full overflow-y-auto overscroll-contain px-4 py-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center mt-16 md:mt-24 px-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-lg font-semibold mb-4">
                  AI
                </div>
                <p className="text-lg font-medium text-gray-700 dark:text-zinc-200">Ask me anything!</p>
                <p className="text-sm text-gray-400 dark:text-zinc-500 mt-1 mb-6">Pick a starting point or type your own message.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => sendMessage(suggestion)}
                      className="text-left text-sm px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-200 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex flex-col gap-1 animate-message-in ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                {/* Bubble */}
                <div className={`flex gap-2 max-w-[85%] sm:max-w-[75%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  {msg.role === 'user' ? <UserAvatar /> : <AssistantAvatar />}
                  {msg.role === 'user' ? (
                    <div className="rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed bg-blue-600 text-white min-w-0 whitespace-pre-wrap wrap-anywhere">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="rounded-2xl rounded-bl-sm px-5 py-4 text-sm bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 shadow-sm min-w-0 wrap-anywhere">
                      {msg.content ? (
                        <AssistantMessage content={msg.content} />
                      ) : (
                        <span className="flex gap-1">
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Action buttons below bubble */}
                {msg.content && (
                  <div className={`flex items-center gap-1 px-1 ${msg.role === 'user' ? 'flex-row-reverse mr-9' : 'flex-row ml-9'}`}>
                    {/* Branch navigator — shown once this message has been edited */}
                    {msg.role === 'user' && msg.branches && msg.branches.length > 1 && (
                      <div className="flex items-center gap-0.5 text-xs text-gray-400 dark:text-zinc-500">
                        <button
                          onClick={() => switchBranch(i, -1)}
                          title="Previous version"
                          disabled={loading}
                          className="p-1 rounded hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors disabled:opacity-40"
                        >
                          <ChevronLeftIcon />
                        </button>
                        <span className="tabular-nums">
                          {(msg.activeBranch ?? 0) + 1}/{msg.branches.length}
                        </span>
                        <button
                          onClick={() => switchBranch(i, 1)}
                          title="Next version"
                          disabled={loading}
                          className="p-1 rounded hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors disabled:opacity-40"
                        >
                          <ChevronRightIcon />
                        </button>
                      </div>
                    )}

                    {/* Copy button — both user and assistant */}
                    <button
                      onClick={() => copyText(msg.content, i, msg.role)}
                      title="Copy"
                      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
                    >
                      {copiedIndex === i ? (
                        <>
                          <CheckIcon />
                          <span className="text-green-500">Copied</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    {/* Edit button — only user messages */}
                    {msg.role === 'user' && (
                      <button
                        onClick={() => startEdit(i)}
                        title="Edit"
                        disabled={loading}
                        className="disabled:opacity-40 flex items-center gap-1 px-2 py-1 rounded-md text-xs text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
                      >
                        <EditIcon />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}

            <div ref={bottomRef} />
          </div>

          {showScrollButton && (
            <button
              onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
              title="Scroll to bottom"
              className="absolute bottom-4 right-4 z-10 flex items-center justify-center w-9 h-9 rounded-full bg-white dark:bg-zinc-700 border border-gray-200 dark:border-zinc-600 shadow-md text-gray-500 dark:text-zinc-300 hover:text-gray-800 dark:hover:text-white transition-colors"
            >
              <ArrowDownIcon />
            </button>
          )}
        </div>

        {/* Edit mode banner */}
        {editingIndex !== null && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border-t border-amber-200 dark:border-amber-700 px-4 py-2 flex items-center justify-between">
            <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
              Editing message — responses after this will be replaced
            </span>
            <button
              onClick={cancelEdit}
              className="text-xs text-amber-700 dark:text-amber-400 hover:underline"
            >
              Cancel
            </button>
          </div>
        )}

        <div
          className="bg-white dark:bg-zinc-800 border-t border-gray-200 dark:border-zinc-700 px-4 py-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {tooLong && (
            <p role="alert" className="max-w-3xl mx-auto mb-2 text-xs text-red-600 dark:text-red-400">
              Message is too long: {input.length.toLocaleString()} of {MAX_MESSAGE_CHARS.toLocaleString()} characters.
            </p>
          )}
          <div className={`flex items-end gap-2 max-w-3xl mx-auto border rounded-2xl bg-gray-50 dark:bg-zinc-700 px-2 py-2 focus-within:ring-2 transition-colors ${editingIndex !== null
              ? 'border-amber-400 dark:border-amber-500 focus-within:ring-amber-400'
              : 'border-gray-300 dark:border-zinc-600 focus-within:ring-blue-500'
            }`}>
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                // isComposing: Enter is picking a suggestion in Hindi and other input tools
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              placeholder={editingIndex !== null ? 'Edit your message...' : 'Type your message...'}
              className="flex-1 resize-none max-h-[200px] bg-transparent px-2 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-400 focus:outline-none"
            />
            {loading ? (
              <button
                onClick={stopGenerating}
                title="Stop generating"
                className="flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-full text-white transition-colors bg-red-500 hover:bg-red-600"
              >
                <span className="w-3 h-3 bg-white rounded-sm" />
              </button>
            ) : (
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || tooLong}
                title={editingIndex !== null ? 'Update' : 'Send'}
                className={`flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-full text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${editingIndex !== null
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-blue-600 hover:bg-blue-700'
                  }`}
              >
                {editingIndex !== null ? <CheckIcon /> : <SendIcon />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
