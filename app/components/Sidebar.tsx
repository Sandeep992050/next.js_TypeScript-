'use client'

import { useState } from 'react'
import type { ChatSession } from '../lib/types'

interface SidebarProps {
  sessions: ChatSession[]
  activeId: string
  isOpen: boolean
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onClose: () => void
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
    </svg>
  )
}

// Hidden until hover on desktop; always visible on touch screens, which can't hover.
const ACTION_CLASS =
  'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 text-gray-400 transition-opacity'

export default function Sidebar({ sessions, activeId, isOpen, onSelect, onCreate, onDelete, onRename, onClose }: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')

  const startRename = (session: ChatSession) => {
    setEditingId(session.id)
    setDraftTitle(session.title)
  }

  const commitRename = (id: string) => {
    const title = draftTitle.trim()
    if (title) onRename(id, title)
    setEditingId(null)
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 flex-shrink-0 bg-gray-100 dark:bg-zinc-950 border-r border-gray-200 dark:border-zinc-800 flex flex-col transition-transform duration-200 ease-out md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
      <div className="p-3">
        <button
          onClick={onCreate}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-2 transition-colors"
        >
          <PlusIcon />
          New chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {sessions.map((session) => (
          <div
            key={session.id}
            onClick={() => {
              if (editingId === session.id) return
              onSelect(session.id)
              onClose()
            }}
            onDoubleClick={() => startRename(session)}
            className={`group flex items-center gap-2 rounded-lg px-3 py-2 text-sm cursor-pointer transition-colors ${
              session.id === activeId
                ? 'bg-white dark:bg-zinc-800 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-800/60'
            }`}
          >
            {editingId === session.id ? (
              <input
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={() => commitRename(session.id)}
                onKeyDown={(e) => {
                  // Enter also confirms a suggestion in Hindi and other input tools.
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) commitRename(session.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                className="flex-1 min-w-0 bg-transparent border border-blue-400 rounded px-1 outline-none"
              />
            ) : (
              <span className="flex-1 min-w-0 truncate">{session.title}</span>
            )}

            {editingId !== session.id && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  startRename(session)
                }}
                onDoubleClick={(e) => e.stopPropagation()}
                title="Rename chat"
                className={`${ACTION_CLASS} hover:text-blue-500`}
              >
                <PencilIcon />
              </button>
            )}

            <button
              onDoubleClick={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation()
                onDelete(session.id)
              }}
              title="Delete chat"
              className={`${ACTION_CLASS} hover:text-red-500`}
            >
              <TrashIcon />
            </button>
          </div>
        ))}

        {sessions.length === 0 && (
          <p className="text-xs text-gray-400 dark:text-zinc-600 text-center mt-6">No chats yet</p>
        )}
      </div>
      </aside>
    </>
  )
}
