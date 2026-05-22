<script>
  import { onMount } from 'svelte'
  import { api } from './api.js'

  let mcpServers = $state([])
  let models = $state([])
  let activeTab = $state('mcp')
  let loading = $state(true)
  let error = $state('')

  // Modal state
  let showModal = $state(false)
  let modalMode = $state('create') // 'create' | 'edit'
  let modalType = $state('mcp')    // 'mcp' | 'model'
  let editId = $state(null)

  // MCP form
  let mcpForm = $state({ name: '', transport: 'stdio', command: '', args: '', env: '{}', url: '' })

  // Model form
  let modelForm = $state({ name: '', provider: 'openai', apiKey: '', baseUrl: '', model: '', isActive: false })

  onMount(async () => {
    try {
      const [mcpData, modelData] = await Promise.all([
        api.getMcpServers(),
        api.getModels(),
      ])
      mcpServers = mcpData.servers || mcpData
      models = modelData.models || modelData
    } catch (err) {
      error = err.message
    } finally {
      loading = false
    }
  })

  // --- MCP CRUD ---
  function openCreateMcp() {
    modalMode = 'create'
    modalType = 'mcp'
    editId = null
    mcpForm = { name: '', transport: 'stdio', command: '', args: '', env: '{}', url: '' }
    showModal = true
  }

  function openEditMcp(server) {
    modalMode = 'edit'
    modalType = 'mcp'
    editId = server.id
    mcpForm = {
      name: server.name,
      transport: server.transport || 'stdio',
      command: server.command || '',
      args: (server.args || []).join(' ') || '',
      env: JSON.stringify(server.env || {}, null, 2),
      url: server.url || '',
    }
    showModal = true
  }

  async function saveMcp() {
    const data = {
      name: mcpForm.name,
      transport: mcpForm.transport,
      command: mcpForm.transport === 'stdio' ? mcpForm.command : undefined,
      args: mcpForm.transport === 'stdio' ? mcpForm.args.split(/\s+/).filter(Boolean) : undefined,
      env: mcpForm.transport === 'stdio' ? JSON.parse(mcpForm.env) : undefined,
      url: mcpForm.transport === 'sse' ? mcpForm.url : undefined,
    }

    if (modalMode === 'create') {
      await api.createMcpServer(data)
      const res = await api.getMcpServers()
      mcpServers = res.servers || res
    } else {
      await api.updateMcpServer(editId, data)
      const res = await api.getMcpServers()
      mcpServers = res.servers || res
    }
    showModal = false
  }

  async function deleteMcp(id) {
    if (!confirm('Delete this MCP server?')) return
    await api.deleteMcpServer(id)
    const res = await api.getMcpServers()
    mcpServers = res.servers || res
  }

  // --- Model CRUD ---
  function openCreateModel() {
    modalMode = 'create'
    modalType = 'model'
    editId = null
    modelForm = { name: '', provider: 'openai', apiKey: '', baseUrl: '', model: '', isActive: false }
    showModal = true
  }

  function openEditModel(model) {
    modalMode = 'edit'
    modalType = 'model'
    editId = model.id
    modelForm = {
      name: model.name,
      provider: model.provider || 'openai',
      apiKey: model.apiKey || '',
      baseUrl: model.baseUrl || '',
      model: model.model || '',
      isActive: model.isActive || false,
    }
    showModal = true
  }

  async function saveModel() {
    const data = {
      name: modelForm.name,
      provider: modelForm.provider,
      apiKey: modelForm.apiKey || undefined,
      baseUrl: modelForm.baseUrl || undefined,
      model: modelForm.model,
      isActive: modelForm.isActive,
    }

    if (modalMode === 'create') {
      await api.createModel(data)
      const res = await api.getModels()
      models = res.models || res
    } else {
      await api.updateModel(editId, data)
      const res = await api.getModels()
      models = res.models || res
    }
    showModal = false
  }

  async function deleteModel(id) {
    if (!confirm('Delete this model?')) return
    await api.deleteModel(id)
    const res = await api.getModels()
    models = res.models || res
  }

  async function setActive(id) {
    await api.setActiveModel(id)
    const res = await api.getModels()
    models = res.models || res
  }

  // --- Utils ---
  function transportBadgeColor(transport) {
    return transport === 'sse' ? 'bg-purple-500/20 text-purple-300' : 'bg-green-500/20 text-green-300'
  }

  function activeBadge(isActive) {
    return isActive ? 'bg-green-500/20 text-green-300' : 'bg-gray-500/20 text-gray-400'
  }
</script>

<div class="min-h-screen bg-gray-950">
  <!-- Header -->
  <header class="border-b border-gray-800 bg-gray-900">
    <div class="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <a href="/" class="text-gray-400 hover:text-white transition-colors" aria-label="Back to chat">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </a>
        <div>
          <h1 class="text-lg font-semibold text-white">Sebastian Butler</h1>
          <p class="text-xs text-gray-500">Management Dashboard</p>
        </div>
      </div>
      <a href="/api/auth/logout" class="text-sm text-gray-400 hover:text-white transition-colors">Sign Out</a>
    </div>
  </header>

  <div class="max-w-5xl mx-auto px-4 py-6">
    {#if error}
      <div class="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">{error}</div>
    {/if}

    <!-- Tabs -->
    <div class="flex gap-1 bg-gray-900 rounded-xl p-1 border border-gray-800 mb-6">
      <button
        class="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors {activeTab === 'mcp' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}"
        onclick={() => activeTab = 'mcp'}
      >
        MCP Servers
      </button>
      <button
        class="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors {activeTab === 'models' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}"
        onclick={() => activeTab = 'models'}
      >
        LLM Models
      </button>
    </div>

    <!-- MCP Tab -->
    {#if activeTab === 'mcp'}
      <div class="bg-gray-900 rounded-xl border border-gray-800">
        <div class="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 class="text-sm font-semibold text-white">MCP Servers</h2>
          <button onclick={openCreateMcp} class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors">
            + Add Server
          </button>
        </div>

        {#if loading}
          <div class="p-12 text-center text-gray-500">Loading...</div>
        {:else if mcpServers.length === 0}
          <div class="p-12 text-center">
            <p class="text-gray-500 text-sm">No MCP servers configured</p>
            <button onclick={openCreateMcp} class="mt-3 text-blue-400 hover:text-blue-300 text-sm transition-colors">Add your first server</button>
          </div>
        {:else}
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="text-left text-gray-500 text-xs uppercase tracking-wider">
                  <th class="px-6 py-3 font-medium">Name</th>
                  <th class="px-6 py-3 font-medium">Transport</th>
                  <th class="px-6 py-3 font-medium">Endpoint</th>
                  <th class="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-800">
                {#each mcpServers as server}
                  <tr class="hover:bg-gray-800/50 transition-colors">
                    <td class="px-6 py-4 text-white font-medium">{server.name}</td>
                    <td class="px-6 py-4">
                      <span class="text-xs px-2 py-0.5 rounded-full {transportBadgeColor(server.transport)}">
                        {server.transport}
                      </span>
                    </td>
                    <td class="px-6 py-4 text-gray-400 font-mono text-xs">
                      {server.transport === 'stdio' ? server.command : server.url}
                    </td>
                    <td class="px-6 py-4 text-right">
                      <button onclick={() => openEditMcp(server)} class="text-gray-400 hover:text-blue-400 text-xs mr-3 transition-colors">Edit</button>
                      <button onclick={() => deleteMcp(server.id)} class="text-gray-400 hover:text-red-400 text-xs transition-colors">Delete</button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    {/if}

    <!-- Models Tab -->
    {#if activeTab === 'models'}
      <div class="bg-gray-900 rounded-xl border border-gray-800">
        <div class="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 class="text-sm font-semibold text-white">LLM Models</h2>
          <button onclick={openCreateModel} class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors">
            + Add Model
          </button>
        </div>

        {#if loading}
          <div class="p-12 text-center text-gray-500">Loading...</div>
        {:else if models.length === 0}
          <div class="p-12 text-center">
            <p class="text-gray-500 text-sm">No models configured</p>
            <button onclick={openCreateModel} class="mt-3 text-blue-400 hover:text-blue-300 text-sm transition-colors">Add your first model</button>
          </div>
        {:else}
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="text-left text-gray-500 text-xs uppercase tracking-wider">
                  <th class="px-6 py-3 font-medium">Name</th>
                  <th class="px-6 py-3 font-medium">Provider</th>
                  <th class="px-6 py-3 font-medium">Model</th>
                  <th class="px-6 py-3 font-medium">Status</th>
                  <th class="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-800">
                {#each models as model}
                  <tr class="hover:bg-gray-800/50 transition-colors">
                    <td class="px-6 py-4 text-white font-medium">{model.name}</td>
                    <td class="px-6 py-4 text-gray-400">{model.provider}</td>
                    <td class="px-6 py-4 text-gray-400 font-mono text-xs">{model.model}</td>
                    <td class="px-6 py-4">
                      <span class="text-xs px-2 py-0.5 rounded-full {activeBadge(model.isActive)}">
                        {model.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td class="px-6 py-4 text-right">
                      {#if !model.isActive}
                        <button onclick={() => setActive(model.id)} class="text-gray-400 hover:text-green-400 text-xs mr-3 transition-colors">Activate</button>
                      {/if}
                      <button onclick={() => openEditModel(model)} class="text-gray-400 hover:text-blue-400 text-xs mr-3 transition-colors">Edit</button>
                      <button onclick={() => deleteModel(model.id)} class="text-gray-400 hover:text-red-400 text-xs transition-colors">Delete</button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>

<!-- Modal -->
{#if showModal}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <button class="absolute inset-0 bg-black/60" onclick={() => showModal = false} aria-label="Close modal"></button>
    <div class="relative bg-gray-900 rounded-xl border border-gray-800 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
      <h3 class="text-lg font-semibold text-white mb-4">
        {modalMode === 'create' ? 'Add' : 'Edit'} {modalType === 'mcp' ? 'MCP Server' : 'Model'}
      </h3>

      {#if modalType === 'mcp'}
        <div class="space-y-4">
          <div>
            <label for="mcp-name" class="block text-sm text-gray-300 mb-1">Name</label>
            <input id="mcp-name" bind:value={mcpForm.name} class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label for="mcp-transport" class="block text-sm text-gray-300 mb-1">Transport</label>
            <select id="mcp-transport" bind:value={mcpForm.transport} class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="stdio">stdio</option>
              <option value="sse">SSE</option>
            </select>
          </div>
          {#if mcpForm.transport === 'stdio'}
            <div>
              <label for="mcp-command" class="block text-sm text-gray-300 mb-1">Command</label>
              <input id="mcp-command" bind:value={mcpForm.command} placeholder="e.g. npx" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label for="mcp-args" class="block text-sm text-gray-300 mb-1">Arguments (space-separated)</label>
              <input id="mcp-args" bind:value={mcpForm.args} placeholder="e.g. -y @modelcontextprotocol/server-filesystem /path" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label for="mcp-env" class="block text-sm text-gray-300 mb-1">Environment Variables (JSON)</label>
              <textarea id="mcp-env" bind:value={mcpForm.env} rows="3" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"></textarea>
            </div>
          {:else}
            <div>
              <label for="mcp-url" class="block text-sm text-gray-300 mb-1">URL</label>
              <input id="mcp-url" bind:value={mcpForm.url} placeholder="e.g. http://localhost:3001/sse" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          {/if}
        </div>
      {:else}
        <div class="space-y-4">
          <div>
            <label for="model-name" class="block text-sm text-gray-300 mb-1">Name</label>
            <input id="model-name" bind:value={modelForm.name} placeholder="e.g. My DeepSeek" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label for="model-provider" class="block text-sm text-gray-300 mb-1">Provider</label>
            <select id="model-provider" bind:value={modelForm.provider} class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="openai">OpenAI Compatible</option>
              <option value="deepseek">DeepSeek</option>
              <option value="anthropic">Anthropic</option>
              <option value="ollama">Ollama</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label for="model-apikey" class="block text-sm text-gray-300 mb-1">API Key</label>
            <input id="model-apikey" bind:value={modelForm.apiKey} type="password" placeholder="sk-..." class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label for="model-baseurl" class="block text-sm text-gray-300 mb-1">Base URL</label>
            <input id="model-baseurl" bind:value={modelForm.baseUrl} placeholder="e.g. https://api.openai.com/v1" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label for="model-id" class="block text-sm text-gray-300 mb-1">Model ID</label>
            <input id="model-id" bind:value={modelForm.model} placeholder="e.g. deepseek-chat" class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div class="flex items-center gap-2">
            <input type="checkbox" id="isActive" bind:checked={modelForm.isActive} class="rounded bg-gray-800 border-gray-700 text-blue-600 focus:ring-blue-500" />
            <label for="isActive" class="text-sm text-gray-300">Set as active model</label>
          </div>
        </div>
      {/if}

      <div class="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-800">
        <button onclick={() => showModal = false} class="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">Cancel</button>
        <button
          onclick={modalType === 'mcp' ? saveMcp : saveModel}
          class="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
        >
          {modalMode === 'create' ? 'Create' : 'Save'}
        </button>
      </div>
    </div>
  </div>
{/if}
