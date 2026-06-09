import { io, type Socket } from 'socket.io-client'
import { getToken } from './auth'

// Strip /api/v1 to get the raw server origin
const SOCKET_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/api\/v1\/?$/, '')

let socket: Socket | null = null

export function getSocket(): Socket {
  if (socket && (socket.connected || socket.active)) return socket

  socket?.removeAllListeners()
  socket?.disconnect()

  socket = io(`${SOCKET_URL}/messages`, {
    auth: { token: getToken() },
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  })

  return socket
}

export function disconnectSocket() {
  socket?.removeAllListeners()
  socket?.disconnect()
  socket = null
}
