<script>
  import { onMount, onDestroy } from 'svelte'
  import { connect, disconnect, sendMessage, newChat, clearMessages, messages, isConnected, isThinking, sessions, sessionId, switchSession, models, activeModel, fetchModels } from './chat.js'

  let { sessionId: initialSessionId = null } = $props()

  let input = $state('')
  let chatContainer = $state(null)
  let showSidebar = $state(false)

  onMount(() => {
    connect(initialSessionId)
  })

  onDestroy(() => {
    disconnect()
  })

  $effect(() => {
    if ($messages.length && chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight
    }
  })

  function handleSubmit(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || !$isConnected) return
    sendMessage(text)
    input = ''
  }

  function handleKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleSubmit(e)
    }
  }
</script>

<div class="flex h-full bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100">
  <!-- Sidebar -->
  {#if showSidebar}
    <div class="fixed inset-0 z-40 bg-black/50 md:hidden" role="presentation" onclick={() => showSidebar = false} onkeydown={(e) => e.key === 'Escape' && (showSidebar = false)}></div>
  {/if}
  <aside class="fixed md:relative z-50 inset-y-0 left-0 w-80 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-transform duration-200 {showSidebar ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}">
    <!-- Sidebar header -->
    <div class="p-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-800">
      <button onclick={newChat} class="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full border border-gray-300 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        New chat
      </button>
      <button onclick={() => showSidebar = false} class="md:hidden p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg" aria-label="Close sidebar">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- Session list -->
    <div class="flex-1 overflow-y-auto p-2 space-y-1">
      {#each $sessions as session}
        <button
          onclick={() => switchSession(session.id)}
          class="w-full text-left px-3 py-2.5 text-sm rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors truncate {$sessionId === session.id ? 'bg-gray-200 dark:bg-gray-800 font-medium' : ''}"
        >
          {session.title || new Date(session.createdAt).toLocaleDateString() || 'Chat session'}
        </button>
      {/each}
      {#if $sessions.length === 0}
        <div class="px-3 py-8 text-center text-sm text-gray-400">
          <p>Chat history will appear here</p>
        </div>
      {/if}
    </div>

    <!-- Sidebar footer -->
    <div class="p-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
      <a href="/dashboard" class="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        Settings
      </a>
    </div>
  </aside>

  <!-- Main chat area -->
  <div class="flex-1 flex flex-col min-w-0">
    <!-- Top bar -->
    <header class="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
      <div class="flex items-center gap-3">
        <button onclick={() => showSidebar = true} class="md:hidden p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg" aria-label="Open sidebar">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
        <div class="hidden md:flex items-center gap-2">
          <select
            class="text-sm bg-transparent border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            onchange={(e) => {
              const selectedId = e.target.value
              if (selectedId) {
                fetch('/api/models/' + selectedId + '/activate', { method: 'PUT' })
                  .then(r => r.json())
                  .then(() => fetchModels())
                  .catch(() => {})
              }
            }}
          >
            {#each $models as model}
              <option value={model.id} selected={$activeModel?.id === model.id}>
                {model.name}
              </option>
            {/each}
          </select>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <span class="flex items-center gap-1.5 text-xs {$isConnected ? 'text-green-600 dark:text-green-400' : 'text-red-500'}">
          <span class="w-1.5 h-1.5 rounded-full {$isConnected ? 'bg-green-500' : 'bg-red-500'}"></span>
          {$isConnected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
    </header>

    <!-- Messages -->
    <div bind:this={chatContainer} class="flex-1 overflow-y-auto">
      {#if $messages.length === 0}
        <!-- Gemini-style empty state -->
        <div class="flex flex-col items-center justify-center h-full px-6">
          <div class="w-12 h-12 mb-6">
            <svg viewBox="0 0 48 48" fill="none" class="w-full h-full">
              <rect width="48" height="48" rx="12" fill="url(#g-blue)" />
              <path d="M16 24l6 6 10-10" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              <defs>
                <linearGradient id="g-blue" x1="0" y1="0" x2="48" y2="48">
                  <stop stop-color="#3b82f6" />
                  <stop offset="1" stop-color="#1d4ed8" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <h1 class="text-2xl font-semibold mb-2">Hello! I'm Sebastian</h1>
          <p class="text-sm text-gray-500 dark:text-gray-400 text-center max-w-md mb-8">
            Your AI butler. I can help with a variety of tasks using my tools.
          </p>

          <!-- Suggestion chips -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
            <button onclick={() => { input = 'What tools do you have available?'; handleSubmit(new Event('submit')); }} class="text-left p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
              <div class="text-sm font-medium mb-1">Explore tools</div>
              <div class="text-xs text-gray-500">See what MCP tools I have</div>
            </button>
            <button onclick={() => { input = 'Help me get started'; handleSubmit(new Event('submit')); }} class="text-left p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
              <div class="text-sm font-medium mb-1">Get started</div>
              <div class="text-xs text-gray-500">Learn what I can do for you</div>
            </button>
          </div>
        </div>
      {:else}
        <div class="max-w-3xl mx-auto px-4 py-6 space-y-6">
          {#each $messages as msg}
            <div class="flex gap-4 {msg.role === 'user' ? 'flex-row-reverse' : ''}">
              <div class="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium {msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}">
                {msg.role === 'user' ? 'U' : 'S'}
              </div>
              <div class="max-w-[85%] min-w-0">
                {#if msg.role === 'assistant' && msg.content === '...'}
                  <div class="flex items-center gap-1.5 py-2">
                    <span class="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
                    <span class="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
                    <span class="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
                  </div>
                {:else if msg.role === 'assistant'}
                  <div class="markdown-body text-sm leading-relaxed"><div>{@html msg.rendered}</div></div>
                {:else}
                  <div class="bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed"><div>{@html msg.rendered}</div></div>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <!-- Input area -->
    <div class="px-4 pb-4 pt-2">
      <div class="max-w-3xl mx-auto">
        <form onsubmit={handleSubmit} class="relative">
          <div class="flex items-end gap-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-2xl px-4 py-2 focus-within:border-gray-400 dark:focus-within:border-gray-500 shadow-sm transition-colors">
            <textarea
              bind:value={input}
              onkeydown={handleKeydown}
              placeholder="Message Sebastian..."
              rows="1"
              class="flex-1 bg-transparent resize-none outline-none text-sm py-1.5 max-h-40 placeholder-gray-400"
              oninput={e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px' }}
            ></textarea>
            <button
              type="submit"
              disabled={!$isConnected || !input.trim()}
              aria-label="Send message"
              class="flex-shrink-0 p-1.5 rounded-full {$isConnected && input.trim() ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'} transition-colors disabled:cursor-not-allowed"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </form>
        <p class="text-center text-xs text-gray-400 mt-2">Sebastian Butler may display inaccurate info. Verify important facts.</p>
      </div>
    </div>
  </div>
</div>
