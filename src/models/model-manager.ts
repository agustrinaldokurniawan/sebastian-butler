import { loadConfig, getActiveModel, setActiveModel, type ModelConfig } from "./model-config-store.js";
import { resetClient } from "../llm/client.js";

class ModelManager {
  private activeModel: ModelConfig | null = null;

  async initialize(): Promise<void> {
    await loadConfig();
    const m = await getActiveModel(); this.activeModel = m ?? null;
    if (this.activeModel) {
      console.log("[Model] Active: " + this.activeModel.name + " (" + this.activeModel.modelName + ")");
    }
  }

  getActiveModel(): ModelConfig | null { return this.activeModel; }

  async switchModel(modelId: string): Promise<boolean> {
    const success = await setActiveModel(modelId);
    if (success) {
      this.activeModel = await getActiveModel();
      resetClient();
      console.log("[Model] Switched to: " + (this.activeModel?.name || ""));
    }
    return success;
  }

  getModelName(): string { return this.activeModel?.name || "Unknown"; }
}

export const modelManager = new ModelManager();
