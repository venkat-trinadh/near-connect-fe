'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { MessageCircle, Menu, RefreshCw, Check, CheckCheck } from 'lucide-react'
import { api, ApiError, type Conversation, type Message } from '@/lib/api'
import { getToken, getStoredUser } from '@/lib/auth'
import { getSocket } from '@/lib/socket'
import { AvatarCircle } from '@/components/discover/avatar-circle'
import { BottomNav } from '@/components/discover/bottom-nav'
import { DesktopSidebar, SideNavDrawer } from '@/components/discover/side-nav'
import type { Socket } from 'socket.io-client'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatConvTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now  = new Date()
  const diffMs   = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60_000)

  if (diffMins < 1)  return 'now'
  if (diffMins < 60) return `${diffMins}m`
  const diffH = Math.floor(diffMins / 60)
  if (diffH < 24)   return `${diffH}h`
  const diffD = Math.floor(diffH / 24)
  if (diffD === 1)   return 'Yesterday'
  if (diffD < 7)     return date.toLocaleDateString('en', { weekday: 'short' })
  return date.toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

function lastMsgPreview(conv: Conversation, myId: number): string {
  const lm = conv.lastMessage
  if (!lm) return 'No messages yet'
  if (lm.deletedForEveryone) {
    return lm.senderId === myId ? 'You deleted this message' : 'This message was deleted'
  }
  const prefix = lm.senderId === myId ? 'You: ' : ''
  return `${prefix}${lm.content ?? ''}`
}

// ─── Read receipt icon ────────────────────────────────────────────────────────

function ConvReceipt({ status }: { status: string }) {
  if (status === 'READ')      return <CheckCheck className="size-3.5 shrink-0 text-indigo-500" />
  if (status === 'DELIVERED') return <CheckCheck className="size-3.5 shrink-0 text-gray-400" />
  return <Check className="size-3.5 shrink-0 text-gray-400" />
}

// ─── Conversation row ─────────────────────────────────────────────────────────

function ConversationRow({
  conv,
  myId,
  onClick,
}: {
  conv: Conversation
  myId: number
  onClick: () => void
}) {
  const hasUnread = conv.unreadCount > 0
  const lm = conv.lastMessage

  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3.5 transition-colors hover:bg-gray-50 active:bg-gray-100 md:px-6"
    >
      {/* Avatar with online dot */}
      <div className="relative shrink-0">
        <AvatarCircle
          name={conv.user.displayName}
          avatarId={conv.user.avatarId}
          size="md"
          ringClass="ring-2 ring-white shadow-sm"
        />
        {conv.isOnline && (
          <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-white bg-emerald-500" />
        )}
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1 text-left">
        <div className="flex items-baseline justify-between gap-2">
          <p className={`truncate text-sm ${hasUnread ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>
            {conv.user.displayName ?? 'Unknown'}
          </p>
          {lm && (
            <span className="shrink-0 text-[11px] text-gray-400">
              {formatConvTime(lm.createdAt)}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          {lm && lm.senderId === myId && !lm.deletedForEveryone && (
            <ConvReceipt status={lm.status} />
          )}
          <p className={`truncate text-xs ${hasUnread ? 'font-semibold text-gray-700' : 'text-gray-400'}`}>
            {lastMsgPreview(conv, myId)}
          </p>
          {hasUnread && (
            <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
              {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex flex-1 items-center justify-center py-20">
      <div className="relative size-10">
        <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600" />
      </div>
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  const router = useRouter()
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-5 flex size-20 items-center justify-center rounded-full bg-indigo-50">
        <MessageCircle className="size-9 text-indigo-400" />
      </div>
      <p className="text-base font-bold text-gray-800">No messages yet</p>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-gray-400">
        Connect with people nearby and start a conversation. Your chats will appear here.
      </p>
      <button
        onClick={() => router.push('/discover')}
        className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 active:scale-[0.97]"
      >
        Discover people
      </button>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MessagesPage() {
  const router  = useRouter()
  const storedUser = getStoredUser()
  const myId    = storedUser ? parseInt(storedUser.id, 10) : 0

  const [userName, setUserName] = React.useState<string | null>(storedUser?.fullName ?? null)
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  const socketRef = React.useRef<Socket | null>(null)

  // ── Auth guard ────────────────────────────────────────────────────────────

  React.useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/welcome')
      return
    }
    loadConversations()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Load conversations ────────────────────────────────────────────────────

  async function loadConversations(isRefresh = false) {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await api.getConversations()
      setConversations(res.data ?? [])
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 401) {
        router.replace('/auth/welcome')
        return
      }
      toast.error('Failed to load conversations')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // ── Socket for real-time conversation list updates ────────────────────────

  React.useEffect(() => {
    if (!getToken() || !myId) return

    const socket = getSocket()
    socketRef.current = socket

    function handleNewMessage(msg: Message) {
      const otherId = msg.senderId === myId ? msg.receiverId : msg.senderId
      setConversations(prev => {
        const existing = prev.find(c => c.user.id === otherId)
        const updatedLast = {
          id: msg.id,
          senderId: msg.senderId,
          content: msg.content,
          status: msg.status,
          createdAt: msg.createdAt,
          deletedForEveryone: false,
        }
        if (existing) {
          const updated: Conversation = {
            ...existing,
            lastMessage: updatedLast,
            unreadCount:
              msg.senderId !== myId ? existing.unreadCount + 1 : existing.unreadCount,
          }
          return [updated, ...prev.filter(c => c.user.id !== otherId)]
        }
        // New conversation partner — refresh list to get user details
        loadConversations()
        return prev
      })
    }

    function handleOnlineStatus(data: { userId: number; isOnline: boolean }) {
      setConversations(prev =>
        prev.map(c =>
          c.user.id === data.userId ? { ...c, isOnline: data.isOnline } : c,
        ),
      )
    }

    function handleMessagesRead(data: { byUserId: number }) {
      setConversations(prev =>
        prev.map(c => {
          if (c.user.id !== data.byUserId) return c
          return {
            ...c,
            unreadCount: 0,
            lastMessage: c.lastMessage
              ? { ...c.lastMessage, status: 'READ' as const }
              : null,
          }
        }),
      )
    }

    socket.on('new_message', handleNewMessage)
    socket.on('online_status', handleOnlineStatus)
    socket.on('messages_read', handleMessagesRead)

    return () => {
      socket.off('new_message', handleNewMessage)
      socket.off('online_status', handleOnlineStatus)
      socket.off('messages_read', handleMessagesRead)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId])

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F2F4F8]">
      {/* Desktop sidebar */}
      <DesktopSidebar userName={userName} />

      {/* Tablet drawer */}
      <SideNavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} userName={userName} />

      {/* Main column */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Header */}
        <header className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            {/* Hamburger — tablet only */}
            <button
              className="hidden size-9 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 md:flex xl:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Messages</h1>
              {conversations.length > 0 && (
                <p className="text-[11px] text-gray-400">
                  {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => loadConversations(true)}
            disabled={refreshing}
            className="flex size-9 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-40"
            aria-label="Refresh"
          >
            <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </header>

        {/* Content */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {loading ? (
            <Spinner />
          ) : conversations.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="divide-y divide-gray-50">
              {conversations.map(conv => (
                <ConversationRow
                  key={conv.user.id}
                  conv={conv}
                  myId={myId}
                  onClick={() => router.push(`/messages/${conv.user.id}`)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Mobile bottom nav */}
        <BottomNav />
      </div>
    </div>
  )
}
