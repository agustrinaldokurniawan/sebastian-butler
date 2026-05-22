import { writable, get } from 'svelte/store'
import { marked } from 'marked'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import json from 'highlight.js/lib/languages/json'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import xml from 'highlight.js/lib/languages/xml'
import sql from 'highlight.js/lib/languages/sql'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('python', python)
hljs.registerLanguage('json', json)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('css', css)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('sql', sql)

marked.setOptions({
  highlight: function (code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try { return hljs.highlight(code, { language: lang }).value } catch {}
    }
    try { return hljs.highlightAuto(code).value } catch {}
    return code
  },
})

export const messages = writable([])
export const isConnected = writable(false)
export const isThinking = writable(false)
export const sessionId = writable(null)
export const sessions = writable([])
export const models = writable([])
export const activeModel = writable(null)

let ws = null
let messageIdCounter = 0

function renderMarkdown(text) {
  return marked.parse(text, { breaks: true })
}

export function connect(initialSessionId) {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  const wsUrl = `${protocol}//${location.host}/ws`
  ws = new WebSocket(wsUrl)

  ws.onopen = () => {
    isConnected.set(true)
    fetchModels()
    // If we have an initial session ID from the URL, load it
    if (initialSessionId) {
      ws.send(JSON.stringify({ type: 'load-session', sessionId: initialSessionId }))
    }
  }

  ws.onclose = () => {
    isConnected.set(false)
  }

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data)
    if (data.type === 'error') {
      messages.update(m => {
        const last = m[m.length - 1]
        if (last && last.role === 'assistant' && last.content === '...') {
          m[m.length - 1] = { ...last, content: `Error: ${data.message}`, rendered: data.message }
        }
        return m
      })
      isThinking.set(false)
    } else if (data.type === 'session-created') {
      sessionId.set(data.sessionId)
      // Update the URL to reflect the current session
      window.history.replaceState(null, '', '/chat/' + data.sessionId)
      fetchSessions()
    } else if (data.type === 'history') {
      const msgs = data.messages.map((msg, i) => ({
        id: ++messageIdCounter,
        role: msg.role,
        content: msg.content,
        rendered: renderMarkdown(msg.content),
      }))
      messages.set(msgs)
    } else if (data.type === 'response' || data.type === 'stream') {
      messages.update(m => {
        const last = m[m.length - 1]
        const text = data.content || data.text || ''
        if (last && last.role === 'assistant') {
          m[m.length - 1] = {
            ...last,
            content: text,
            rendered: renderMarkdown(text),
          }
        } else {
          m.push({ id: ++messageIdCounter, role: 'assistant', content: text, rendered: renderMarkdown(text) })
        }
        return m
      })
    } else if (data.type === 'done') {
      isThinking.set(false)
      fetchSessions()
      fetchModels()
    }
  }
}

async function fetchSessions() {
  try {
    const res = await fetch('/api/sessions')
    if (res.ok) {
      const data = await res.json()
      sessions.set(data.sessions || [])
    }
  } catch {}
}

export async function fetchModels() {
  try {
    const [modelsRes, activeRes] = await Promise.all([
      fetch('/api/models'),
      fetch('/api/models/active'),
    ])
    if (modelsRes.ok) {
      const data = await modelsRes.json()
      // The public endpoint returns the array directly; the auth one wraps it
      models.set(Array.isArray(data) ? data : data.models || [])
    }
    if (activeRes.ok) {
      const data = await activeRes.json()
      activeModel.set(data.model || null)
    }
  } catch {}
}

export function sendMessage(text) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return

  const id = ++messageIdCounter
  messages.update(m => [
    ...m,
    { id, role: 'user', content: text, rendered: renderMarkdown(text) },
    { id: id + 0.5, role: 'assistant', content: '...', rendered: '...' },
  ])
  isThinking.set(true)

  // Include the current sessionId so the server doesn't need to track it
  ws.send(JSON.stringify({ type: 'message', content: text, sessionId: get(sessionId) }))
}

export function newChat() {
  sessionId.set(null)
  messages.set([])
  window.history.pushState(null, '', '/chat')
}

export function switchSession(sid) {
  messages.set([])
  window.history.pushState(null, '', '/chat/' + sid)
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'switch-session', sessionId: sid }))
  }
}

export function disconnect() {
  if (ws) ws.close()
}

export function clearMessages() {
  messages.set([])
}
