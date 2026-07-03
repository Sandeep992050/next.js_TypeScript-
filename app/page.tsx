'use client'

import dynamic from 'next/dynamic'

// Chat state hydrates from localStorage, so this never needs to render on the server.
const ChatUI = dynamic(() => import('./components/ChatUI'), { ssr: false })

export default function Home() {
  return <ChatUI />
}
