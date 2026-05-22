const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (res.status === 401) {
    window.location.href = '/login'
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || 'Request failed')
  }
  return res.json()
}

export const api = {
  // MCP servers
  getMcpServers() { return request('/mcp-servers') },
  createMcpServer(data) { return request('/mcp-servers', { method: 'POST', body: JSON.stringify(data) }) },
  updateMcpServer(id, data) { return request(`/mcp-servers/${id}`, { method: 'PUT', body: JSON.stringify(data) }) },
  deleteMcpServer(id) { return request(`/mcp-servers/${id}`, { method: 'DELETE' }) },

  // Models
  getModels() { return request('/models') },
  createModel(data) { return request('/models', { method: 'POST', body: JSON.stringify(data) }) },
  updateModel(id, data) { return request(`/models/${id}`, { method: 'PUT', body: JSON.stringify(data) }) },
  deleteModel(id) { return request(`/models/${id}`, { method: 'DELETE' }) },
  setActiveModel(id) { return request(`/models/${id}/activate`, { method: 'PUT' }) },
}
