import { z } from 'zod';
import { getPrisma } from '../lib/prisma.js';

export const ModelConfigSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  provider: z.string().default('openai-compatible'),
  baseUrl: z.string().url(),
  apiKey: z.string(),
  modelName: z.string().min(1),
  enabled: z.boolean().default(true),
});

export type ModelConfig = z.infer<typeof ModelConfigSchema>;

function toModelConfig(row: any): ModelConfig {
  return {
    id: row.id,
    name: row.name,
    provider: row.provider,
    baseUrl: row.baseUrl,
    apiKey: row.apiKey,
    modelName: row.modelName,
    enabled: row.enabled,
  };
}

export async function loadConfig(): Promise<void> {
  // Nothing to preload — Prisma handles it lazily
}

export async function getModels(): Promise<ModelConfig[]> {
  const rows = await getPrisma().llmModel.findMany({ orderBy: { createdAt: 'asc' } });
  return rows.map(toModelConfig);
}

export async function getModel(id: string): Promise<ModelConfig | undefined> {
  const row = await getPrisma().llmModel.findUnique({ where: { id } });
  return row ? toModelConfig(row) : undefined;
}

export async function addModel(input: Omit<ModelConfig, 'id'>): Promise<ModelConfig> {
  // If this is the first model, make it active automatically
  const count = await getPrisma().llmModel.count();
  const row = await getPrisma().llmModel.create({
    data: {
      name: input.name,
      provider: input.provider || 'openai-compatible',
      baseUrl: input.baseUrl,
      apiKey: input.apiKey,
      modelName: input.modelName,
      enabled: input.enabled ?? true,
      isActive: count === 0,
    },
  });
  return toModelConfig(row);
}

export async function updateModel(id: string, input: Partial<Omit<ModelConfig, 'id'>>): Promise<ModelConfig | undefined> {
  const existing = await getPrisma().llmModel.findUnique({ where: { id } });
  if (!existing) return undefined;

  const row = await getPrisma().llmModel.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.provider !== undefined && { provider: input.provider }),
      ...(input.baseUrl !== undefined && { baseUrl: input.baseUrl }),
      ...(input.apiKey !== undefined && { apiKey: input.apiKey }),
      ...(input.modelName !== undefined && { modelName: input.modelName }),
      ...(input.enabled !== undefined && { enabled: input.enabled }),
    },
  });
  return toModelConfig(row);
}

export async function deleteModel(id: string): Promise<boolean> {
  try {
    const deleted = await getPrisma().llmModel.delete({ where: { id } });
    // If the deleted model was active, activate the first remaining model
    if (deleted.isActive) {
      const first = await getPrisma().llmModel.findFirst({ orderBy: { createdAt: 'asc' } });
      if (first) {
        await getPrisma().llmModel.update({ where: { id: first.id }, data: { isActive: true } });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function getActiveModel(): Promise<ModelConfig | null> {
  const row = await getPrisma().llmModel.findFirst({
    where: { isActive: true },
  });
  if (row) return toModelConfig(row);
  // If none is active, return the first one
  const first = await getPrisma().llmModel.findFirst({ orderBy: { createdAt: 'asc' } });
  return first ? toModelConfig(first) : null;
}

export async function setActiveModel(id: string): Promise<boolean> {
  const exists = await getPrisma().llmModel.findUnique({ where: { id } });
  if (!exists) return false;

  // Transaction: unset all, set one
  await getPrisma().$transaction([
    getPrisma().llmModel.updateMany({ where: { isActive: true }, data: { isActive: false } }),
    getPrisma().llmModel.update({ where: { id }, data: { isActive: true } }),
  ]);
  return true;
}

export function getCachedConfig(): null {
  return null;
}
