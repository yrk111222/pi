import type { Model, OpenAICompletionsCompat, ThinkingLevelMap } from "../../src/types.ts";
import { defineProvider, modelsDevModels } from "../define.ts";
import { getEffortThinkingLevelMap } from "../reasoning.ts";

// ModelScope (魔搭社区) API inference, https://modelscope.cn.
// OpenAI-compatible Chat Completions at https://api-inference.modelscope.cn/v1.
// Auth: ModelScope SDK token (ms-...) as MODELSCOPE_API_KEY.
//
// The catalog is derived from models.dev (provider "modelscope"), refreshed
// against the live service in anomalyco/models.dev#15282 (merged 2026-12-17):
// the previous seven 2025-era models are retired and replaced by the models the
// gateway actually serves.
//
// Thinking control uses the qwen format: `enable_thinking` toggles reasoning and
// `reasoning_effort` carries each model's own levels. DeepSeek's native
// `thinking.type` does not route through this gateway, so the level map is set
// here (which also keeps the shared DeepSeek family rules from overriding it).
// models.dev records the on/off toggle separately from the effort list, so off
// is mapped to the qwen toggle ("off" -> enable_thinking=false) rather than an
// effort level.
const COMPAT: OpenAICompletionsCompat = {
	thinkingFormat: "qwen",
	supportsStore: false,
	supportsReasoningEffort: true,
};

const LEVELS = ["minimal", "low", "medium", "high", "xhigh", "max"] as const;

export default defineProvider({
	id: "modelscope",
	models: (ctx) =>
		modelsDevModels(ctx, "modelscope", {
			api: "openai-completions",
			baseUrl: "https://api-inference.modelscope.cn/v1",
			recordReasoning: false,
			skipDeprecated: true,
			map: (model, source): Model<"openai-completions"> => {
				if (!model.reasoning) {
					return { ...model, compat: { ...COMPAT, supportsReasoningEffort: false } };
				}
				const options = source.reasoningOptions ?? [];
				const hasToggle = options.some((option) => option.type === "toggle");
				const effort = getEffortThinkingLevelMap(options);
				const thinkingLevelMap: ThinkingLevelMap = { off: hasToggle ? "off" : null };
				for (const level of LEVELS) {
					thinkingLevelMap[level] = effort ? effort[level] : null;
				}
				return {
					...model,
					compat: { ...COMPAT, supportsReasoningEffort: effort !== undefined },
					thinkingLevelMap,
				};
			},
		}),
	compat: {
		"openai-completions": {
			supportsDeveloperRole: false,
		},
	},
});