import { openAICompletionsApi } from "../api/openai-completions.lazy.ts";
import { envApiKeyAuth } from "../auth/helpers.ts";
import { createProvider, type Provider } from "../models.ts";
import { MODELSCOPE_MODELS } from "./modelscope.models.ts";

/**
 * ModelScope (魔搭社区) — Alibaba's model hub inference service.
 * OpenAI-compatible Chat Completions endpoint; the API key is the ModelScope
 * SDK token (an "ms-..." token) issued from ModelScope → Account → Access Token.
 *
 * https://modelscope.cn/docs/model-service/API-Inference/intro
 */
export function modelscopeProvider(): Provider<"openai-completions"> {
	return createProvider({
		id: "modelscope",
		name: "ModelScope",
		baseUrl: "https://api-inference.modelscope.cn/v1",
		auth: { apiKey: envApiKeyAuth("ModelScope API key", ["MODELSCOPE_API_KEY"]) },
		models: Object.values(MODELSCOPE_MODELS),
		api: openAICompletionsApi(),
	});
}
