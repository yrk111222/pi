import { afterEach, describe, expect, it } from "vitest";
import { getModel, getModels } from "../src/compat.ts";
import { findEnvKeys, getEnvApiKey } from "../src/env-api-keys.ts";

const originalModelscopeApiKey = process.env.MODELSCOPE_API_KEY;

afterEach(() => {
	if (originalModelscopeApiKey === undefined) {
		delete process.env.MODELSCOPE_API_KEY;
	} else {
		process.env.MODELSCOPE_API_KEY = originalModelscopeApiKey;
	}
});

describe("ModelScope models", () => {
	it("registers the Qwen3.8-27B model via OpenAI-compatible Chat Completions API", () => {
		const model = getModel("modelscope", "Qwen/Qwen3.8-27B");

		expect(model).toBeDefined();
		expect(model.api).toBe("openai-completions");
		expect(model.provider).toBe("modelscope");
		expect(model.baseUrl).toBe("https://api-inference.modelscope.cn/v1");
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text", "image"]);
		expect(model.contextWindow).toBe(262144);
		expect(model.maxTokens).toBe(131072);
	});

	it("registers Qwen3.8 Flash Next with the Qwen3.8 effort levels", () => {
		const model = getModel("modelscope", "Qwen/Qwen3.8-Flash-Next");
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text", "image"]);
		expect(model.contextWindow).toBe(262144);
		expect(model.thinkingLevelMap).toMatchObject({ off: "off", low: "low", medium: "medium", xhigh: "xhigh" });
	});

	it("registers the Qwen3.5 family as toggle-only (effort gradations show no effect)", () => {
		for (const id of [
			"Qwen/Qwen3.5-27B",
			"Qwen/Qwen3.5-35B-A3B",
			"Qwen/Qwen3.5-122B-A10B",
			"Qwen/Qwen3.5-397B-A17B",
		] as const) {
			const model = getModel("modelscope", id);
			expect(model.reasoning).toBe(true);
			expect(model.input).toEqual(["text", "image"]);
			expect(model.contextWindow).toBe(262144);
			expect(model.maxTokens).toBe(65536);
			expect(model.thinkingLevelMap).toMatchObject({ off: "off", low: null, medium: null, xhigh: null });
			expect(model.compat).toMatchObject({ supportsReasoningEffort: false });
		}
	});

	it("registers Qwen4-35B-A3B with its own effort set and output cap", () => {
		const model = getModel("modelscope", "Qwen/Qwen4-35B-A3B");
		expect(model.contextWindow).toBe(1048576);
		expect(model.maxTokens).toBe(262144);
		expect(model.input).toEqual(["text", "image"]);
		expect(model.thinkingLevelMap).toMatchObject({ off: "off", low: "low", high: "high", xhigh: "xhigh", medium: null });
	});

	it("registers GLM-5.2 with the thinking toggle and high/max effort", () => {
		const model = getModel("modelscope", "ZhipuAI/GLM-5.2");
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text"]);
		expect(model.contextWindow).toBe(1000000);
		expect(model.thinkingLevelMap).toMatchObject({ off: "off", high: "high", max: "max" });
	});

	it("registers DeepSeek V4 Pro 0813 as a text-only checkpoint", () => {
		const model = getModel("modelscope", "deepseek-ai/DeepSeek-V4-Pro-0813");
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text"]);
		expect(model.contextWindow).toBe(1000000);
		expect(model.maxTokens).toBe(384000);
		expect(model.thinkingLevelMap).toMatchObject({ off: "off", low: "low", high: "high", max: "max" });
	});

	it("registers the DeepSeek V4.1 Flash checkpoints with image input", () => {
		for (const id of [
			"deepseek-ai/DeepSeek-V4.1-Flash-1017",
			"deepseek-ai/DeepSeek-V4.1-Flash-1214",
		] as const) {
			const model = getModel("modelscope", id);
			expect(model.reasoning).toBe(true);
			expect(model.input).toEqual(["text", "image"]);
			expect(model.contextWindow).toBe(1000000);
			expect(model.maxTokens).toBe(384000);
			expect(model.thinkingLevelMap).toMatchObject({ off: "off", low: "low", high: "high", max: "max" });
		}
	});

	it("derives the catalog from models.dev: 11 live models, no long-tail entries", () => {
		const ids = getModels("modelscope").map((model) => model.id);
		expect(ids).toHaveLength(11);
		for (const dropped of [
			"ZhipuAI/GLM-4.7-Flash",
			"Shanghai_AI_Laboratory/Intern-S2-Preview",
			"mistralai/Mistral-Large-Instruct-2407",
			"nex-agi/Nex-N2.5-Pro",
			"nex-agi/Nex-N2.5-mini",
			"MiniMax/MiniMax-M1-80k",
		]) {
			expect(ids).not.toContain(dropped);
		}
	});

	it("carries the catalog compat default for OpenAI Completions", () => {
		const model = getModel("modelscope", "Qwen/Qwen3.8-27B");
		expect(model.compat).toMatchObject({ supportsDeveloperRole: false });
	});

	it("resolves MODELSCOPE_API_KEY", () => {
		process.env.MODELSCOPE_API_KEY = "test-modelscope-key";

		expect(getEnvApiKey("modelscope")).toBe("test-modelscope-key");
		expect(findEnvKeys("modelscope")).toEqual(["MODELSCOPE_API_KEY"]);
	});
});