import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Sidebar from '../Sidebar'
import type { ChatSession } from '../../lib/types'

function makeSession(overrides: Partial<ChatSession> = {}): ChatSession {
  return {
    id: 's1',
    title: 'Session one',
    messages: [],
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  }
}

function renderSidebar(overrides: Partial<React.ComponentProps<typeof Sidebar>> = {}) {
  const props = {
    sessions: [makeSession()],
    activeId: 's1',
    isOpen: true,
    onSelect: vi.fn(),
    onCreate: vi.fn(),
    onDelete: vi.fn(),
    onRename: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<Sidebar {...props} />)
  return props
}

describe('Sidebar', () => {
  it('renders every session title', () => {
    renderSidebar({
      sessions: [makeSession({ id: 's1', title: 'First' }), makeSession({ id: 's2', title: 'Second' })],
    })
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('Second')).toBeInTheDocument()
  })

  it('shows an empty state when there are no sessions', () => {
    renderSidebar({ sessions: [] })
    expect(screen.getByText('No chats yet')).toBeInTheDocument()
  })

  it('calls onCreate when "New chat" is clicked', () => {
    const props = renderSidebar()
    fireEvent.click(screen.getByText('New chat'))
    expect(props.onCreate).toHaveBeenCalledTimes(1)
  })

  it('calls onSelect and onClose when a session is clicked', () => {
    const props = renderSidebar()
    fireEvent.click(screen.getByText('Session one'))
    expect(props.onSelect).toHaveBeenCalledWith('s1')
    expect(props.onClose).toHaveBeenCalledTimes(1)
  })

  it('calls onDelete without triggering onSelect', () => {
    const props = renderSidebar()
    fireEvent.click(screen.getByTitle('Delete chat'))
    expect(props.onDelete).toHaveBeenCalledWith('s1')
    expect(props.onSelect).not.toHaveBeenCalled()
  })

  it('renames a session on double-click, edit, and Enter', () => {
    const props = renderSidebar()
    fireEvent.doubleClick(screen.getByText('Session one'))

    const input = screen.getByDisplayValue('Session one')
    fireEvent.change(input, { target: { value: 'Renamed chat' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(props.onRename).toHaveBeenCalledWith('s1', 'Renamed chat')
  })

  it('discards the rename on Escape', () => {
    const props = renderSidebar()
    fireEvent.doubleClick(screen.getByText('Session one'))

    const input = screen.getByDisplayValue('Session one')
    fireEvent.change(input, { target: { value: 'Ignored' } })
    fireEvent.keyDown(input, { key: 'Escape' })

    expect(props.onRename).not.toHaveBeenCalled()
    expect(screen.getByText('Session one')).toBeInTheDocument()
  })

  it('does not rename to a blank title', () => {
    const props = renderSidebar()
    fireEvent.doubleClick(screen.getByText('Session one'))

    const input = screen.getByDisplayValue('Session one')
    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(props.onRename).not.toHaveBeenCalled()
  })
})
