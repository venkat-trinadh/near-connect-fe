'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  Trash2,
  Send,
  Loader2,
  UserX,
  RefreshCw,
  MapPin,
  Briefcase,
  Languages,
  Smile,
  AlertCircle,
  Menu,
} from 'lucide-react'
import {
  api,
  ApiError,
  type Message,
  type ChatData,
  type ConversationUser,
  type ChatStatus,
  type UserProfile,
} from '@/lib/api'
import { getToken, getStoredUser } from '@/lib/auth'
import { getSocket } from '@/lib/socket'
import { AvatarCircle } from '@/components/discover/avatar-circle'
import { DesktopSidebar, SideNavDrawer } from '@/components/discover/side-nav'
import type { Socket } from 'socket.io-client'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMsgTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDateLabel(dateStr: string): string {
  const date  = new Date(dateStr)
  const now   = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const msgD  = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  if (msgD === today) return 'Today'
  if (msgD === today - 86_400_000) return 'Yesterday'
  return date.toLocaleDateString('en', {
    month: 'long',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  })
}

function formatLastSeen(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  const diffMs  = Date.now() - new Date(dateStr).getTime()
  const diffMin = Math.floor(diffMs / 60_000)
  if (diffMin < 2)  return 'last seen just now'
  if (diffMin < 60) return `last seen ${diffMin}m ago`
  const diffH = Math.floor(diffMin / 60)
  if (diffH < 24)   return `last seen ${diffH}h ago`
  return `last seen ${new Date(dateStr).toLocaleDateString('en', { month: 'short', day: 'numeric' })}`
}

function isSameDay(a: string, b: string): boolean {
  const da = new Date(a)
  const db = new Date(b)
  return da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000

// ─── Read receipt ─────────────────────────────────────────────────────────────

function ReadReceipt({ status }: { status: string }) {
  if (status === 'READ')      return <CheckCheck className="size-3.5 shrink-0 text-indigo-500" />
  if (status === 'DELIVERED') return <CheckCheck className="size-3.5 shrink-0 text-gray-400" />
  return <Check className="size-3.5 shrink-0 text-gray-300" />
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingBubble() {
  return (
    <div className="flex items-end gap-2 px-4 py-1">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200" />
      <div className="flex items-center gap-1.5 rounded-[0_12px_12px_12px] bg-white px-4 py-3 shadow-sm">
        <span className="size-2 rounded-full bg-gray-400 animate-typing-1" />
        <span className="size-2 rounded-full bg-gray-400 animate-typing-2" />
        <span className="size-2 rounded-full bg-gray-400 animate-typing-3" />
      </div>
    </div>
  )
}

// ─── Date divider ─────────────────────────────────────────────────────────────

function DateDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="h-px flex-1 bg-gray-100" />
      <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-semibold text-gray-400">
        {label}
      </span>
      <div className="h-px flex-1 bg-gray-100" />
    </div>
  )
}

// ─── Message bubble ───────────────────────────────────────────────────────────

interface BubbleProps {
  msg: Message
  isMe: boolean
  showAvatar: boolean
  otherUser: ConversationUser
  onContextMenu: (e: React.MouseEvent | React.TouchEvent, msg: Message) => void
}

function MessageBubble({ msg, isMe, showAvatar, otherUser, onContextMenu }: BubbleProps) {
  const isDeleted = msg.deletedForEveryone
  const content   = isDeleted
    ? (isMe ? 'You deleted this message' : 'This message was deleted')
    : (msg.content ?? '')

  const longPressRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  function startLongPress(e: React.TouchEvent) {
    longPressRef.current = setTimeout(() => onContextMenu(e, msg), 500)
  }
  function cancelLongPress() {
    if (longPressRef.current) clearTimeout(longPressRef.current)
  }

  return (
    <div className={`flex items-end gap-2 px-4 py-0.5 ${isMe ? 'flex-row-reverse' : ''}`}>
      {/* Spacer / avatar for received messages */}
      {!isMe && (
        showAvatar
          ? <AvatarCircle name={otherUser.displayName} avatarId={otherUser.avatarId} size="xs" />
          : <div className="size-7 shrink-0" />
      )}

      <div className={`flex max-w-[75%] flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
        {/* Bubble */}
        <div
          className={[
            'relative cursor-pointer select-text px-4 py-2.5 text-sm leading-relaxed',
            'transition-opacity active:opacity-80',
            isDeleted
              ? 'italic text-gray-400 bg-gray-50 border border-gray-200'
              : isMe
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-900 border border-gray-100 shadow-sm',
          ].join(' ')}
          style={{
            borderRadius: isMe ? '12px 0 12px 12px' : '0 12px 12px 12px',
          }}
          onContextMenu={e => { e.preventDefault(); if (!isDeleted) onContextMenu(e, msg) }}
          onTouchStart={e => { if (!isDeleted) startLongPress(e) }}
          onTouchEnd={cancelLongPress}
          onTouchMove={cancelLongPress}
        >
          {content}
        </div>

        {/* Time + receipt */}
        <div className="flex items-center gap-1 px-0.5">
          <span className="text-[10px] text-gray-400">{formatMsgTime(msg.createdAt)}</span>
          {isMe && !isDeleted && <ReadReceipt status={msg.status} />}
        </div>
      </div>
    </div>
  )
}

// ─── Context menu ─────────────────────────────────────────────────────────────

interface ContextMenuState {
  msg: Message
  x: number
  y: number
}

interface ContextMenuProps {
  state: ContextMenuState
  myId: number
  onCopy: () => void
  onDeleteForMe: () => void
  onDeleteForEveryone: () => void
  onClose: () => void
}

function ContextMenu({ state, myId, onCopy, onDeleteForMe, onDeleteForEveryone, onClose }: ContextMenuProps) {
  const { msg, x, y } = state
  const isMe       = msg.senderId === myId
  const canDeleteAll = isMe && Date.now() - new Date(msg.createdAt).getTime() < TWO_HOURS_MS

  // Close on outside click
  React.useEffect(() => {
    function handler(e: MouseEvent) {
      const target = e.target as HTMLElement
      if (!target.closest('[data-context-menu]')) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  // Position the menu within viewport
  const menuWidth  = 176
  const menuHeight = canDeleteAll ? 140 : 108
  const safeX = Math.min(x, window.innerWidth  - menuWidth  - 8)
  const safeY = Math.min(y, window.innerHeight - menuHeight - 8)

  return (
    <div
      data-context-menu
      className="fixed z-50 w-44 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_20px_25px_-5px_rgba(0,0,0,0.12),0_8px_10px_-6px_rgba(0,0,0,0.08)]"
      style={{ left: safeX, top: Math.max(8, safeY) }}
    >
      <button
        onClick={onCopy}
        className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
      >
        <Copy className="size-4 shrink-0 text-gray-400" />
        Copy text
      </button>
      <div className="h-px bg-gray-50" />
      <button
        onClick={onDeleteForMe}
        className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
      >
        <Trash2 className="size-4 shrink-0 text-gray-400" />
        Delete for me
      </button>
      {canDeleteAll && (
        <>
          <div className="h-px bg-gray-50" />
          <button
            onClick={onDeleteForEveryone}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-red-500 transition-colors hover:bg-red-50"
          >
            <Trash2 className="size-4 shrink-0" />
            Delete for everyone
          </button>
        </>
      )}
    </div>
  )
}

// ─── Ice-breaker screen ───────────────────────────────────────────────────────

interface IceBreakerProps {
  otherUser: ConversationUser
  profile: UserProfile | null
  suggestions: string[]
  onSuggestion: (text: string) => void
}

function IceBreaker({ otherUser, profile, suggestions, onSuggestion }: IceBreakerProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-6 py-8">
      {/* Profile card */}
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        {/* Avatar area */}
        <div className="flex flex-col items-center gap-3 bg-gradient-to-b from-indigo-50 to-white px-6 pb-5 pt-8">
          <AvatarCircle
            name={otherUser.displayName}
            avatarId={otherUser.avatarId}
            size="xl"
            ringClass="ring-4 ring-white shadow-md"
          />
          <div className="text-center">
            <p className="text-lg font-bold text-gray-900">{otherUser.displayName ?? 'Someone'}</p>
            {otherUser.username && (
              <p className="text-sm text-gray-400">@{otherUser.username}</p>
            )}
          </div>
        </div>

        {/* Profile details */}
        <div className="space-y-2 px-6 pb-6 pt-2">
          {profile?.area && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MapPin className="size-3.5 shrink-0 text-gray-400" />
              {profile.area}
            </div>
          )}
          {profile?.occupation && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Briefcase className="size-3.5 shrink-0 text-gray-400" />
              {profile.occupation}
            </div>
          )}
          {profile?.languages && profile.languages.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Languages className="size-3.5 shrink-0 text-gray-400" />
              {profile.languages.join(', ')}
            </div>
          )}
          {profile?.bio && (
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-gray-600">{profile.bio}</p>
          )}
          {profile && profile.sharedInterests.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.sharedInterests.slice(0, 4).map(i => (
                <span
                  key={i}
                  className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                >
                  {i}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Suggestions */}
      <div className="w-full max-w-sm">
        <p className="mb-3 text-center text-sm font-semibold text-gray-500">
          Start the conversation ✨
        </p>
        <div className="flex flex-col gap-2">
          {suggestions.map(s => (
            <button
              key={s}
              onClick={() => onSuggestion(s)}
              className="w-full rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-left text-sm text-gray-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-[0.98]"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Chat status banners ──────────────────────────────────────────────────────

function RemovedBanner({ otherUserId, onRediscover, onRemoveChat }: {
  otherUserId: number
  onRediscover: () => void
  onRemoveChat: () => void
}) {
  return (
    <div className="mx-4 mb-3 mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col items-center gap-3 px-5 py-5 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-gray-100">
          <UserX className="size-5 text-gray-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-700">Connection removed</p>
          <p className="mt-0.5 text-xs text-gray-400">
            This conversation is read‑only. Reconnect to chat again.
          </p>
        </div>
        <div className="flex w-full gap-2">
          <button
            onClick={onRemoveChat}
            className="flex-1 rounded-xl border border-gray-200 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
          >
            Remove chat
          </button>
          <button
            onClick={onRediscover}
            className="flex-1 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Rediscover them
          </button>
        </div>
      </div>
    </div>
  )
}

function BlockedBanner() {
  return (
    <div className="mx-4 mb-3 mt-2 flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3.5">
      <AlertCircle className="size-4 shrink-0 text-gray-400" />
      <p className="text-sm text-gray-500">This chat is unavailable.</p>
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="relative size-10">
        <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600" />
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ChatPage() {
  const router     = useRouter()
  const params     = useParams()
  const rawId      = params?.userId
  const otherUserId = parseInt(Array.isArray(rawId) ? rawId[0] : (rawId ?? ''), 10)

  const storedUser = getStoredUser()
  const myId       = storedUser ? parseInt(storedUser.id, 10) : 0
  const userName   = storedUser?.fullName ?? null

  // ── State ─────────────────────────────────────────────────────────────────

  const [messages,       setMessages]       = React.useState<Message[]>([])
  const [nextCursor,     setNextCursor]     = React.useState<number | null | undefined>(undefined)
  const [chatStatus,     setChatStatus]     = React.useState<ChatStatus>('ACTIVE')
  const [otherUser,      setOtherUser]      = React.useState<ConversationUser | null>(null)
  const [profile,        setProfile]        = React.useState<UserProfile | null>(null)
  const [suggestions,    setSuggestions]    = React.useState<string[]>([])
  const [isLoadingInit,  setIsLoadingInit]  = React.useState(true)
  const [isLoadingMore,  setIsLoadingMore]  = React.useState(false)
  const [inputText,      setInputText]      = React.useState('')
  const [isSending,      setIsSending]      = React.useState(false)
  const [isOtherTyping,  setIsOtherTyping]  = React.useState(false)
  const [isOnline,       setIsOnline]       = React.useState(false)
  const [lastSeenAt,     setLastSeenAt]     = React.useState<string | null>(null)
  const [contextMenu,    setContextMenu]    = React.useState<ContextMenuState | null>(null)
  const [drawerOpen,     setDrawerOpen]     = React.useState(false)
  const [hideLoading,    setHideLoading]    = React.useState(false)

  // ── Refs ──────────────────────────────────────────────────────────────────

  const listRef        = React.useRef<HTMLDivElement>(null)
  const bottomRef      = React.useRef<HTMLDivElement>(null)
  const topSentinelRef = React.useRef<HTMLDivElement>(null)
  const inputRef       = React.useRef<HTMLTextAreaElement>(null)
  const socketRef      = React.useRef<Socket | null>(null)
  const typingTimer    = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const didScrollInit  = React.useRef(false)

  // ── Guard + initial load ──────────────────────────────────────────────────

  React.useEffect(() => {
    if (!getToken()) { router.replace('/auth/welcome'); return }
    if (isNaN(otherUserId)) { router.replace('/messages'); return }

    loadInitial()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherUserId])

  async function loadInitial() {
    setIsLoadingInit(true)
    try {
      const [chatRes, suggestRes] = await Promise.all([
        api.getChatMessages(otherUserId),
        api.getIceBreakerSuggestions().catch(() => ({ data: [] as string[] })),
      ])

      const { messages: msgs, nextCursor: nc, chatStatus: cs, otherUser: ou } = chatRes.data
      // API returns newest-first; reverse for display (oldest at top)
      setMessages([...(msgs ?? [])].reverse())
      setNextCursor(nc)
      setChatStatus(cs)
      setOtherUser(ou)
      setLastSeenAt(ou.lastSeenAt)
      setSuggestions(suggestRes.data ?? [])

      // Fetch full profile for ice-breaker
      if (msgs.length === 0 && cs === 'ACTIVE') {
        api.getUserProfile(otherUserId)
          .then(r => setProfile(r.data))
          .catch(() => null)
      }
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 401) {
        router.replace('/auth/welcome')
        return
      }
      toast.error('Failed to load chat')
    } finally {
      setIsLoadingInit(false)
    }
  }

  // ── Scroll to bottom after initial load ───────────────────────────────────

  React.useEffect(() => {
    if (!isLoadingInit && !didScrollInit.current) {
      didScrollInit.current = true
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'instant' })
      })
    }
  }, [isLoadingInit])

  // ── Load more on scroll to top ────────────────────────────────────────────

  React.useEffect(() => {
    const sentinel = topSentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && nextCursor && !isLoadingMore) loadMore()
      },
      { threshold: 0.1 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextCursor, isLoadingMore])

  async function loadMore() {
    if (!nextCursor || isLoadingMore) return
    setIsLoadingMore(true)
    const list = listRef.current
    const prevHeight = list?.scrollHeight ?? 0

    try {
      const res = await api.getChatMessages(otherUserId, nextCursor)
      const older = [...(res.data.messages ?? [])].reverse()
      setMessages(prev => [...older, ...prev])
      setNextCursor(res.data.nextCursor)

      // Preserve scroll position
      requestAnimationFrame(() => {
        if (list) {
          list.scrollTop = list.scrollHeight - prevHeight
        }
      })
    } catch {
      toast.error('Failed to load older messages')
    } finally {
      setIsLoadingMore(false)
    }
  }

  // ── Socket setup ──────────────────────────────────────────────────────────

  React.useEffect(() => {
    if (!getToken() || !myId || isNaN(otherUserId)) return

    const socket = getSocket()
    socketRef.current = socket

    socket.emit('join_chat', { otherUserId })

    // Mark existing messages as read
    socket.emit('mark_read', { otherUserId })

    function handleNewMessage(msg: Message) {
      const relevant =
        (msg.senderId === myId && msg.receiverId === otherUserId) ||
        (msg.senderId === otherUserId && msg.receiverId === myId)
      if (!relevant) return

      setMessages(prev => {
        // Avoid duplicates (e.g. from socket ack + server push)
        if (prev.some(m => m.id === msg.id)) return prev
        return [...prev, msg]
      })

      // Mark as read if it's from the other user
      if (msg.senderId === otherUserId) {
        socket.emit('mark_read', { otherUserId })
        // Scroll to bottom
        requestAnimationFrame(() => {
          const list = listRef.current
          if (list) {
            const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 200
            if (nearBottom) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
          }
        })
      } else {
        // My message — always scroll
        requestAnimationFrame(() => {
          bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
        })
      }
    }

    function handleStatusUpdate(data: { messageId: number; status: string }) {
      setMessages(prev =>
        prev.map(m => m.id === data.messageId ? { ...m, status: data.status as Message['status'] } : m),
      )
    }

    function handleTyping(data: { userId: number }) {
      if (data.userId !== otherUserId) return
      setIsOtherTyping(true)
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      })
    }

    function handleStopTyping(data: { userId: number }) {
      if (data.userId !== otherUserId) return
      setIsOtherTyping(false)
    }

    function handleOnlineStatus(data: { userId: number; isOnline: boolean; lastSeenAt: string | null }) {
      if (data.userId !== otherUserId) return
      setIsOnline(data.isOnline)
      if (!data.isOnline && data.lastSeenAt) setLastSeenAt(data.lastSeenAt)
    }

    function handleMessagesRead(data: { byUserId: number }) {
      if (data.byUserId !== otherUserId) return
      setMessages(prev => prev.map(m => m.senderId === myId ? { ...m, status: 'READ' as const } : m))
    }

    function handleMessageDeleted(data: { messageId: number }) {
      setMessages(prev =>
        prev.map(m =>
          m.id === data.messageId
            ? { ...m, deletedForEveryone: true, content: null }
            : m,
        ),
      )
    }

    socket.on('new_message', handleNewMessage)
    socket.on('message_status_updated', handleStatusUpdate)
    socket.on('typing', handleTyping)
    socket.on('stop_typing', handleStopTyping)
    socket.on('online_status', handleOnlineStatus)
    socket.on('messages_read', handleMessagesRead)
    socket.on('message_deleted', handleMessageDeleted)

    return () => {
      socket.emit('leave_chat', { otherUserId })
      if (typingTimer.current) clearTimeout(typingTimer.current)
      socket.emit('typing_stop', { receiverId: otherUserId })

      socket.off('new_message', handleNewMessage)
      socket.off('message_status_updated', handleStatusUpdate)
      socket.off('typing', handleTyping)
      socket.off('stop_typing', handleStopTyping)
      socket.off('online_status', handleOnlineStatus)
      socket.off('messages_read', handleMessagesRead)
      socket.off('message_deleted', handleMessageDeleted)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId, otherUserId])

  // ── Input handling ────────────────────────────────────────────────────────

  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInputText(e.target.value)
    // Auto-resize
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
    // Typing indicator
    socketRef.current?.emit('typing_start', { receiverId: otherUserId })
    if (typingTimer.current) clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit('typing_stop', { receiverId: otherUserId })
    }, 2000)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // ── Send message ──────────────────────────────────────────────────────────

  async function sendMessage(text?: string) {
    const content = (text ?? inputText).trim()
    if (!content || isSending || chatStatus !== 'ACTIVE') return

    setInputText('')
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
    }
    setIsSending(true)

    if (typingTimer.current) clearTimeout(typingTimer.current)
    socketRef.current?.emit('typing_stop', { receiverId: otherUserId })

    try {
      const socket = socketRef.current
      if (!socket) throw new Error('No socket')

      socket.emit(
        'send_message',
        { receiverId: otherUserId, content },
        (ack: Message | null) => {
          if (ack && ack.id) {
            setMessages(prev => {
              if (prev.some(m => m.id === ack.id)) return prev
              return [...prev, ack]
            })
            requestAnimationFrame(() => {
              bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
            })
          }
          setIsSending(false)
        },
      )
    } catch {
      toast.error('Failed to send message')
      setIsSending(false)
    }
  }

  // ── Context menu actions ──────────────────────────────────────────────────

  function openContextMenu(e: React.MouseEvent | React.TouchEvent, msg: Message) {
    let x: number, y: number
    if ('clientX' in e) {
      x = e.clientX; y = e.clientY
    } else {
      const t = e.touches[0] || e.changedTouches[0]
      x = t?.clientX ?? 0; y = t?.clientY ?? 0
    }
    setContextMenu({ msg, x, y })
  }

  async function handleDeleteForMe() {
    if (!contextMenu) return
    const { msg } = contextMenu
    setContextMenu(null)
    try {
      await api.deleteMessage(msg.id, 'ME')
      setMessages(prev => prev.filter(m => m.id !== msg.id))
    } catch {
      toast.error('Failed to delete message')
    }
  }

  async function handleDeleteForEveryone() {
    if (!contextMenu) return
    const { msg } = contextMenu
    setContextMenu(null)
    try {
      await api.deleteMessage(msg.id, 'EVERYONE')
      setMessages(prev =>
        prev.map(m => m.id === msg.id ? { ...m, deletedForEveryone: true, content: null } : m),
      )
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete message')
    }
  }

  function handleCopy() {
    if (!contextMenu?.msg.content) return
    navigator.clipboard.writeText(contextMenu.msg.content)
    toast.success('Copied to clipboard')
    setContextMenu(null)
  }

  // ── Remove chat ───────────────────────────────────────────────────────────

  async function handleRemoveChat() {
    setHideLoading(true)
    try {
      await api.hideConversation(otherUserId)
      toast.success('Conversation removed')
      router.replace('/messages')
    } catch {
      toast.error('Failed to remove conversation')
      setHideLoading(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const canChat = chatStatus === 'ACTIVE'
  const showIceBreaker = !isLoadingInit && canChat && messages.length === 0

  // Build message list with date dividers
  const listItems: React.ReactNode[] = []
  let prevDateStr = ''

  for (let i = 0; i < messages.length; i++) {
    const msg  = messages[i]
    const next = messages[i + 1]

    // Date divider
    const dateLabel = formatDateLabel(msg.createdAt)
    if (!prevDateStr || !isSameDay(prevDateStr, msg.createdAt)) {
      listItems.push(<DateDivider key={`d-${msg.id}`} label={dateLabel} />)
      prevDateStr = msg.createdAt
    }

    // Show avatar only on last message in a consecutive group from same sender
    const isMe       = msg.senderId === myId
    const isLast     = !next || next.senderId !== msg.senderId
    const showAvatar = !isMe && isLast

    listItems.push(
      <MessageBubble
        key={msg.id}
        msg={msg}
        isMe={isMe}
        showAvatar={showAvatar}
        otherUser={otherUser ?? { id: otherUserId, displayName: null, username: null, avatarId: null, lastSeenAt: null }}
        onContextMenu={openContextMenu}
      />,
    )
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F2F4F8]">
      {/* Desktop sidebar */}
      <DesktopSidebar userName={userName} />

      {/* Tablet drawer */}
      <SideNavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} userName={userName} />

      {/* Main chat column */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <header className="flex shrink-0 items-center gap-3 border-b border-gray-100 bg-white px-4 py-3 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
          {/* Back button (mobile/tablet) or hamburger (tablet only) */}
          <button
            onClick={() => router.back()}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 xl:hidden"
            aria-label="Go back"
          >
            <ArrowLeft className="size-5" />
          </button>

          {/* Hamburger tablet only (on desktop the sidebar is always visible) */}
          <button
            className="hidden size-9 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 md:flex xl:hidden"
            onClick={() => setDrawerOpen(true)}
            style={{ display: 'none' }} // hidden — back button covers it
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>

          {/* Avatar + name + presence */}
          <div className="flex flex-1 items-center gap-3 overflow-hidden">
            <div className="relative shrink-0">
              <AvatarCircle
                name={otherUser?.displayName}
                avatarId={otherUser?.avatarId}
                size="sm"
                ringClass="ring-2 ring-white shadow-sm"
              />
              {isOnline && (
                <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-emerald-500" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900">
                {otherUser?.displayName ?? '…'}
              </p>
              <p className="text-[11px] text-gray-400">
                {isOnline ? (
                  <span className="font-semibold text-emerald-500">Online</span>
                ) : (
                  formatLastSeen(lastSeenAt ?? otherUser?.lastSeenAt)
                )}
              </p>
            </div>
          </div>
        </header>

        {/* ── Message list ─────────────────────────────────────────────────── */}
        {isLoadingInit ? (
          <Spinner />
        ) : (
          <div ref={listRef} className="flex flex-1 flex-col overflow-y-auto">

            {/* Sentinel for load-more (appears at top of list) */}
            <div ref={topSentinelRef} className="shrink-0">
              {isLoadingMore && (
                <div className="flex items-center justify-center py-3">
                  <Loader2 className="size-4 animate-spin text-gray-400" />
                </div>
              )}
            </div>

            {/* Ice-breaker / empty chat */}
            {showIceBreaker ? (
              <IceBreaker
                otherUser={otherUser!}
                profile={profile}
                suggestions={suggestions}
                onSuggestion={text => {
                  setInputText(text)
                  inputRef.current?.focus()
                }}
              />
            ) : (
              <div className="flex flex-1 flex-col justify-end py-2">
                {listItems}
              </div>
            )}

            {/* Typing indicator */}
            {isOtherTyping && <TypingBubble />}

            {/* Scroll anchor */}
            <div ref={bottomRef} className="h-px shrink-0" />
          </div>
        )}

        {/* ── Status banners ────────────────────────────────────────────── */}
        {!isLoadingInit && chatStatus === 'REMOVED' && (
          <RemovedBanner
            otherUserId={otherUserId}
            onRediscover={() => router.push('/discover')}
            onRemoveChat={handleRemoveChat}
          />
        )}

        {!isLoadingInit && chatStatus === 'BLOCKED' && <BlockedBanner />}

        {/* ── Input area ───────────────────────────────────────────────── */}
        <div
          className={[
            'shrink-0 border-t border-gray-100 bg-white px-4 py-3',
            !canChat ? 'pointer-events-none opacity-50' : '',
          ].join(' ')}
        >
          <div className="flex items-end gap-2">
            {/* Emoji placeholder */}
            <button
              className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
              onClick={() => toast.info('Emoji picker — coming soon!')}
              aria-label="Emoji"
            >
              <Smile className="size-5" />
            </button>

            {/* Text input */}
            <div className="flex-1 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
              <textarea
                ref={inputRef}
                rows={1}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={canChat ? 'Type a message…' : 'Chat unavailable'}
                disabled={!canChat}
                className="block w-full resize-none bg-transparent text-sm text-gray-900 placeholder-gray-400 outline-none"
                style={{ maxHeight: 120 }}
              />
            </div>

            {/* Send button */}
            <button
              onClick={() => sendMessage()}
              disabled={!inputText.trim() || isSending || !canChat}
              className={[
                'mb-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl transition-all',
                inputText.trim() && canChat
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.94]'
                  : 'bg-gray-100 text-gray-300 cursor-not-allowed',
              ].join(' ')}
              aria-label="Send"
            >
              {isSending
                ? <Loader2 className="size-4 animate-spin" />
                : <Send className="size-4" />
              }
            </button>
          </div>
        </div>
      </div>

      {/* ── Context menu overlay ─────────────────────────────────────────── */}
      {contextMenu && (
        <ContextMenu
          state={contextMenu}
          myId={myId}
          onCopy={handleCopy}
          onDeleteForMe={handleDeleteForMe}
          onDeleteForEveryone={handleDeleteForEveryone}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* Hide loading overlay */}
      {hideLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 shadow-xl">
            <Loader2 className="size-5 animate-spin text-indigo-600" />
            <span className="text-sm font-semibold text-gray-700">Removing…</span>
          </div>
        </div>
      )}
    </div>
  )
}
