import { z } from 'zod';
import { getPrisma } from '../lib/prisma.js';

export const McpServerSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  enabled: z.boolean().default(true),
  transport: z.enum(['stdio', 'sse']),
  command: z.string().optional(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
  url: z.string().optional(),
});

export type McpServer = z.infer<typeof McpServerSchema>;

export interface McpConfig {
  servers: McpServer[];
}

function toMcpServer(row: any): McpServer {
  return {
    id: row.id,
    name: row.name,
    enabled: row.enabled,
    transport: row.transport as 'stdio' | 'sse',
    command: row.command ?? undefined,
    args: row.args ? JSON.parse(row.args) : undefined,
    env: row.env ?? undefined,
    url: row.url ?? undefined,
  };
}

export async function loadConfig(): Promise<McpConfig> {
  const rows = await getPrisma().mcpServer.findMany({ orderBy: { createdAt: 'asc' } });
  return { servers: rows.map(toMcpServer) };
}

export async function getServers(): Promise<McpServer[]> {
  const rows = await getPrisma().mcpServer.findMany({ orderBy: { createdAt: 'asc' } });
  return rows.map(toMcpServer);
}

export async function getServer(id: string): Promise<McpServer | undefined> {
  const row = await getPrisma().mcpServer.findUnique({ where: { id } });
  return row ? toMcpServer(row) : undefined;
}

export async function addServer(input: Omit<McpServer, 'id'>): Promise<McpServer> {
  const row = await getPrisma().mcpServer.create({
    data: {
      name: input.name,
      enabled: input.enabled ?? true,
      transport: input.transport,
      command: input.command ?? null,
      args: input.args ? JSON.stringify(input.args) : null,
      env: input.env ?? undefined,
      url: input.url ?? null,
    },
  });
  return toMcpServer(row);
}

export async function updateServer(id: string, input: Partial<Omit<McpServer, 'id'>>): Promise<McpServer | undefined> {
  const existing = await getPrisma().mcpServer.findUnique({ where: { id } });
  if (!existing) return undefined;

  const row = await getPrisma().mcpServer.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.enabled !== undefined && { enabled: input.enabled }),
      ...(input.transport !== undefined && { transport: input.transport }),
      ...(input.command !== undefined && { command: input.command ?? null }),
      ...(input.args !== undefined && { args: input.args ? JSON.stringify(input.args) : null }),
      ...(input.env !== undefined && { env: input.env }),
      ...(input.url !== undefined && { url: input.url ?? null }),
    },
  });
  return toMcpServer(row);
}

export async function deleteServer(id: string): Promise<boolean> {
  try {
    await getPrisma().mcpServer.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export function getCachedConfig(): null {
  return null;
}
