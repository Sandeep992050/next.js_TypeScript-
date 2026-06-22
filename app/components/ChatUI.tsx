'use client'

import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*\n?/g, '').replace(/```/g, ''))
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+(.+)$/gm, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\[(.+?)\]\(.+?\)/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/^\s*>\s*/gm, '')
    .replace(/^[-|:\s]+$/gm, '')
    .replace(/\|/g, ' | ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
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
          const isBlock = className?.includes('language-')
          if (isBlock) {
            return (
              <code className={`${className} text-sm`} {...props}>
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
        hr: () => <hr className="my-4 border-gray-200 dark:border-zinc-600" />,
      }}
    >
      {content}
    </ReactMarkdown>
  )
}

export default function ChatUI() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const copyText = async (text: string, index: number, role: 'user' | 'assistant') => {
    const plain = role === 'assistant' ? stripMarkdown(text) : text
    await navigator.clipboard.writeText(plain)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  const startEdit = (index: number) => {
    setInput(messages[index].content)
    setEditingIndex(index)
    inputRef.current?.focus()
  }

  const cancelEdit = () => {
    setEditingIndex(null)
    setInput('')
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const baseMessages =
      editingIndex !== null ? messages.slice(0, editingIndex) : messages

    if (editingIndex !== null) setEditingIndex(null)

    const newMessages: Message[] = [...baseMessages, { role: 'user', content: input }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? 'API error')
      }
      const assistantMessage: Message = data.choices[0].message
      setMessages([...newMessages, assistantMessage])
    } catch (err) {
      setMessages([
        ...newMessages,
        { role: 'assistant', content: `Error: ${err instanceof Error ? err.message : 'Something went wrong. Please try again.'}` },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700 px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Chat App</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 dark:text-zinc-500 mt-20">
            <p className="text-lg">Ask me anything!</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            {/* Bubble */}
            {msg.role === 'user' ? (
              <div className="rounded-2xl rounded-br-sm px-4 py-3 max-w-[75%] text-sm leading-relaxed bg-blue-600 text-white">
                {msg.content}
              </div>
            ) : (
              <div className="rounded-2xl rounded-bl-sm px-5 py-4 max-w-[85%] text-sm bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 shadow-sm">
                <AssistantMessage content={msg.content} />
              </div>
            )}

            {/* Action buttons below bubble */}
            <div className={`flex items-center gap-1 px-1 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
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
                  className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
                >
                  <EditIcon />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm px-5 py-4 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 shadow-sm">
              <span className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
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

      <div className="bg-white dark:bg-zinc-800 border-t border-gray-200 dark:border-zinc-700 px-4 py-4">
        <div className="flex gap-3 max-w-3xl mx-auto">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder={editingIndex !== null ? 'Edit your message...' : 'Type your message...'}
            disabled={loading}
            className={`flex-1 border rounded-xl px-4 py-3 text-sm bg-gray-50 dark:bg-zinc-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-400 focus:outline-none focus:ring-2 disabled:opacity-50 transition-colors ${
              editingIndex !== null
                ? 'border-amber-400 dark:border-amber-500 focus:ring-amber-400'
                : 'border-gray-300 dark:border-zinc-600 focus:ring-blue-500'
            }`}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className={`text-white rounded-xl px-6 py-3 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              editingIndex !== null
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {editingIndex !== null ? 'Update' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
