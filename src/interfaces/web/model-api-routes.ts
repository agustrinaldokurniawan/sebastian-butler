import express from "express";
import { requireAuth } from "./auth.js";
import {
  getModels, addModel, updateModel, deleteModel,
  getModel, getActiveModel, setActiveModel,
} from "../../models/model-config-store.js";
import { modelManager } from "../../models/model-manager.js";

export const modelApiRouter = express.Router();

modelApiRouter.use(express.json());
modelApiRouter.use(requireAuth);

// List all models
modelApiRouter.get("/", async (_req, res) => {
  const models = await getModels();
  res.json(models);
});

// Get active model
modelApiRouter.get("/active", async (_req, res) => {
  const model = await getActiveModel();
  res.json(model || null);
});

// Get single model
modelApiRouter.get("/:id", async (req, res) => {
  const model = await getModel(req.params.id);
  if (!model) return res.status(404).json({ error: "Not found" });
  res.json(model);
});

// Add model
modelApiRouter.post("/", async (req, res) => {
  try {
    const model = await addModel(req.body);
    res.status(201).json(model);
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// Update model
modelApiRouter.put("/:id", async (req, res) => {
  const model = await updateModel(req.params.id, req.body);
  if (!model) return res.status(404).json({ error: "Not found" });
  res.json(model);
});

// Activate model
modelApiRouter.put("/:id/activate", async (req, res) => {
  const success = await modelManager.switchModel(req.params.id);
  if (!success) return res.status(404).json({ error: "Model not found" });
  const active = await getActiveModel();
  res.json({ success: true, activeModel: active });
});

// Delete model
modelApiRouter.delete("/:id", async (req, res) => {
  const deleted = await deleteModel(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Not found" });
  res.json({ success: true });
});
