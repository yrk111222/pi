import { afterEach, describe, expect, it } from "vitest";
import { getModel } from "../src/compat.ts";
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

	it("registers the Qwen3.5 family with effort levels", () => {
		for (const id of [
			"Qwen/Qwen3.5-27B",
			"Qwen/Qwen3.5-35B-A3B",
			"Qwen/Qwen3.5-122B-A10B",
			"Qwen/Qwen3.5-397B-A17B",
			"Qwen/Qwen3.8-Flash-Next",
		] as const) {
			const model = getModel("modelscope", id);
			expect(model).toBeDefined();
			expect(model.reasoning).toBe(true);
			expect(model.input).toEqual(["text", "image"]);
			expect(model.contextWindow).toBe(262144);
			expect(model.thinkingLevelMap).toMatchObject({ off: "off", low: "low", medium: "medium", xhigh: "xhigh" });
		}
	});

	it("registers the ZhipuAI GLM models with the thinking toggle", () => {
		const glm47 = getModel("modelscope", "ZhipuAI/GLM-4.7-Flash");
		expect(glm47.reasoning).toBe(true);
		expect(glm47.contextWindow).toBe(202752);
		expect(glm47.thinkingLevelMap).toMatchObject({ off: "off", high: "high" });

		const glm52 = getModel("modelscope", "ZhipuAI/GLM-5.2");
		expect(glm52.contextWindow).toBe(1048576);
	});

	it("registers DeepSeek V4 Pro 0813 as a text-only checkpoint", () => {
		const model = getModel("modelscope", "deepseek-ai/DeepSeek-V4-Pro-0813");
		expect(model).toBeDefined();
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text"]);
		expect(model.contextWindow).toBe(1048576);
	});

	it("registers DeepSeek V4.1 Flash 1017 with image input", () => {
		const model = getModel("modelscope", "deepseek-ai/DeepSeek-V4.1-Flash-1017");
		expect(model).toBeDefined();
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text", "image"]);
		expect(model.contextWindow).toBe(1048576);
	});

	it("registers non-reasoning models without thinking levels", () => {
		for (const id of [
			"mistralai/Mistral-Large-Instruct-2407",
			"nex-agi/Nex-N2.5-Pro",
			"MiniMax/MiniMax-M1-80k",
		] as const) {
			const model = getModel("modelscope", id);
			expect(model).toBeDefined();
			expect(model.reasoning).toBe(false);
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
