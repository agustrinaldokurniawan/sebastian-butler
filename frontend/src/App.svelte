<script>
  import { onMount } from 'svelte'
  import Chat from './lib/Chat.svelte'
  import Dashboard from './lib/Dashboard.svelte'
  import Login from './lib/Login.svelte'

  let route = $state('loading')
  let loggedIn = $state(false)
  let chatSessionId = $state(null)

  onMount(() => {
    const path = window.location.pathname
    if (path === '/login') {
      route = 'login'
    } else if (path === '/dashboard') {
      route = 'dashboard'
    } else if (path.startsWith('/chat/')) {
      route = 'chat'
      chatSessionId = path.replace('/chat/', '')
    } else {
      route = 'chat'
      chatSessionId = null
    }
  })

  function handleLogin() {
    loggedIn = true
    route = 'dashboard'
    window.history.pushState({}, '', '/dashboard')
  }
</script>

{#if route === 'loading'}
  <div class="flex items-center justify-center h-screen">
    <div class="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
  </div>
{:else if route === 'login'}
  <Login on:login={handleLogin} />
{:else if route === 'dashboard'}
  <Dashboard />
{:else}
  <Chat sessionId={chatSessionId} />
{/if}
