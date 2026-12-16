import type { Model, OpenAICompletionsCompat, ThinkingLevelMap } from "../../src/types.ts";
import { defineProvider } from "../define.ts";

// ModelScope (魔搭社区) API inference, https://modelscope.cn.
// OpenAI-compatible Chat Completions at https://api-inference.modelscope.cn/v1.
// Auth: ModelScope SDK token (ms-...) as MODELSCOPE_API_KEY.
//
// The catalog is authored, not derived from models.dev: ModelScope's models.dev
// entry still lists seven 2025-07-era models that the live service no longer
// serves, so modelsDevModels() would produce an entirely dead catalog.
//
// Catalog contents = the models served by GET /v1/models that actually complete
// a request (verified live 2026-11; the listed-but-undeployed third-party
// entries — DeepSeek V4 non-0813/1017 checkpoints, Kimi K3.1 Pro, MiniMax M3,
// Step, LongCat, ERNIE, InternVL — fail with "has no provider supported" or
// access errors, so they are excluded).
//
// contextWindow comes from each model repo's config.json
// (max_position_embeddings). maxTokens falls back to model-family values from
// upstream model cards; ModelScope does not expose per-model output caps
// through its API.
//
// Thinking control, verified live per family:
// - Qwen3.5/3.8, ZhipuAI GLM: `enable_thinking` (pi's "qwen" format, same
//   generation as qwen-token-plan) plus official `reasoning_effort` levels
//   (low/medium/xhigh per model card).
// - DeepSeek V4: DeepSeek's own toggle (`thinking: {type}`) does not route
//   through ModelScope's gateway; the qwen format is accepted instead, so the
//   DeepSeek family rule is deliberately NOT applied here.
// - Intern-S2, Mistral-Large, Nex-N2.5, MiniMax-M1-80k: no reasoning controls
//   observed; Intern-S2 and Nex also ignore enable_thinking and always reason.
const QWEN_COMPAT: OpenAICompletionsCompat = {
	thinkingFormat: "qwen",
	supportsStore: false,
	supportsReasoningEffort: true,
};

const QWEN_EFFORT_LEVELS: ThinkingLevelMap = {
	off: "off",
	minimal: null,
	low: "low",
	medium: "medium",
	high: null,
	xhigh: "xhigh",
	max: null,
};

// GLM models do not document reasoning_effort levels for ModelScope; the
// toggle worked live, so only on/off is declared.
const GLM_COMPAT: OpenAICompletionsCompat = {
	thinkingFormat: "qwen",
	supportsStore: false,
	supportsReasoningEffort: false,
};

const GLM_LEVELS: ThinkingLevelMap = {
	off: "off",
	minimal: null,
	low: null,
	medium: null,
	high: "high",
	xhigh: null,
	max: null,
};

// Intern-S2 ignores enable_thinking; it always reasons, so off is unavailable.
const ALWAYS_THINKING_LEVELS: ThinkingLevelMap = {
	off: null,
	minimal: null,
	low: null,
	medium: null,
	high: "high",
	xhigh: null,
	max: null,
};

const NON_REASONING_COMPAT: OpenAICompletionsCompat = {
	thinkingFormat: "qwen",
	supportsStore: false,
	supportsReasoningEffort: false,
};

function qwenEffortModel(
	id: string,
	name: string,
	contextWindow: number,
	maxTokens: number,
): Model<"openai-completions"> {
	return {
		id,
		name,
		api: "openai-completions",
		provider: "modelscope",
		baseUrl: "https://api-inference.modelscope.cn/v1",
		reasoning: true,
		thinkingLevelMap: QWEN_EFFORT_LEVELS,
		input: ["text", "image"],
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		contextWindow,
		maxTokens,
		compat: QWEN_COMPAT,
	};
}

export default defineProvider({
	id: "modelscope",
	models: () => [
		// Qwen3.8 (context 262144 per config.json; output 131072 per the
		// canonical alibaba/qwen3.8-27b lab entry on models.dev — the card's
		// Best Practices recommend 131072 final-response tokens with 262144
		// reasoning when the framework caps them separately).
		// Image and video input live-tested 2026-12-01 (base64 data URL, the
		// wire format pi sends; pi's input vocabulary has no video, so only
		// image is declared). The gateway rejects images shorter than 10 px
		// on any edge.
		qwenEffortModel("Qwen/Qwen3.8-27B", "Qwen3.8 27B", 262144, 131072),
		qwenEffortModel("Qwen/Qwen3.8-Flash-Next", "Qwen3.8 Flash Next", 262144, 131072),
		// Qwen4 (context 1048576 per config.json; image input live-tested
		// 2026-12-16). Effort verified live (low honoured).
		qwenEffortModel("Qwen/Qwen4-35B-A3B", "Qwen4 35B A3B", 1048576, 131072),
		// Qwen3.5 (context 262144 per config.json; output per the 3.5 series
		// model card's 8-64K reasoning + 16-32K answer guidance, capped at the
		// context window). Image input live-tested 2026-12-01 (Qwen/Qwen3.5-27B).
		qwenEffortModel("Qwen/Qwen3.5-27B", "Qwen3.5 27B", 262144, 65536),
		qwenEffortModel("Qwen/Qwen3.5-35B-A3B", "Qwen3.5 35B A3B", 262144, 65536),
		qwenEffortModel("Qwen/Qwen3.5-122B-A10B", "Qwen3.5 122B A10B", 262144, 65536),
		qwenEffortModel("Qwen/Qwen3.5-397B-A17B", "Qwen3.5 397B A17B", 262144, 65536),
		// ZhipuAI GLM (context per config.json; output 131072 per the GLM family
		// values on models.dev).
		{
			id: "ZhipuAI/GLM-4.7-Flash",
			name: "GLM 4.7 Flash",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: true,
			thinkingLevelMap: GLM_LEVELS,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 202752,
			maxTokens: 131072,
			compat: GLM_COMPAT,
		},
		{
			id: "ZhipuAI/GLM-5.2",
			name: "GLM 5.2",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: true,
			thinkingLevelMap: GLM_LEVELS,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 1048576,
			maxTokens: 131072,
			compat: GLM_COMPAT,
		},
		// DeepSeek V4 checkpoints that ModelScope actually routes (context
		// 1048576 and output 393216 per the DeepSeek V4 family on models.dev).
		{
			id: "deepseek-ai/DeepSeek-V4-Pro-0813",
			name: "DeepSeek V4 Pro 0813",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: true,
			thinkingLevelMap: {
				off: "off",
				minimal: null,
				low: "low",
				medium: null,
				high: "high",
				xhigh: null,
				max: "max",
			},
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 1048576,
			maxTokens: 393216,
			compat: QWEN_COMPAT,
		},
		{
			id: "deepseek-ai/DeepSeek-V4.1-Flash-1017",
			name: "DeepSeek V4.1 Flash 1017",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: true,
			thinkingLevelMap: {
				off: "off",
				minimal: null,
				low: "low",
				medium: null,
				high: "high",
				xhigh: null,
				max: "max",
			},
			// Image input live-tested 2026-12-01 (base64 data URL, the wire
			// format pi sends).
			input: ["text", "image"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 1048576,
			maxTokens: 393216,
			compat: QWEN_COMPAT,
		},
		// Intern-S2 always reasons on this host (enable_thinking ignored).
		{
			id: "Shanghai_AI_Laboratory/Intern-S2-Preview",
			name: "Intern S2 Preview",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: true,
			thinkingLevelMap: ALWAYS_THINKING_LEVELS,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 262144,
			maxTokens: 65536,
			compat: NON_REASONING_COMPAT,
		},
		{
			id: "mistralai/Mistral-Large-Instruct-2407",
			name: "Mistral Large Instruct 2407",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: false,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 131072,
			maxTokens: 131072,
			compat: NON_REASONING_COMPAT,
		},
		{
			id: "nex-agi/Nex-N2.5-Pro",
			name: "Nex N2.5 Pro",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: false,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 262144,
			maxTokens: 65536,
			compat: NON_REASONING_COMPAT,
		},
		{
			id: "nex-agi/Nex-N2.5-mini",
			name: "Nex N2.5 mini",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: false,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 262144,
			maxTokens: 65536,
			compat: NON_REASONING_COMPAT,
		},
		{
			id: "MiniMax/MiniMax-M1-80k",
			name: "MiniMax M1 80k",
			api: "openai-completions",
			provider: "modelscope",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			reasoning: false,
			input: ["text"],
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			contextWindow: 10240000,
			maxTokens: 131072,
			compat: NON_REASONING_COMPAT,
		},
	],
	compat: {
		"openai-completions": {
			supportsDeveloperRole: false,
		},
	},
});
