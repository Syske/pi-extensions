/**
 * Lightweight global `ask_user` tool for pi.
 * Supports one or more questions (asked one at a time) and a free-text
 * "Type something..." option on every question.
 * Install: ~/.pi/agent/extensions/pi-ask-user (or copy index.ts into ~/.pi/agent/extensions/)
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const CUSTOM_LABEL = "Type something...";

interface QuestionResult {
	question: string;
	options: string[];
	answer: string | null;
	wasCustom: boolean;
	cancelled: boolean;
}

interface AskUserDetails {
	results: QuestionResult[];
	cancelled: boolean;
}

export default function askUserExtension(pi: ExtensionAPI) {
	pi.registerTool({
		name: "ask_user",
		label: "Ask User",
		description:
			"Ask the user one or more questions and let them pick one of the provided options or type a custom answer. Multiple questions are shown one at a time in order. Use when a decision or missing information requires user input.",
		parameters: Type.Object({
			questions: Type.Array(
				Type.Object({
					question: Type.String({ description: "The question to show the user" }),
					options: Type.Array(Type.String({ description: "One answer option" }), {
						minItems: 1,
						description: "Answer options for the user to choose from",
					}),
				}),
				{
					minItems: 1,
					description: "One or more questions, asked one at a time in order",
				},
			),
		}),
		executionMode: "sequential",

		async execute(_toolCallId, params, signal, _onUpdate, ctx) {
			const questions = params.questions.map((q) => ({
				question: q.question.trim(),
				options: q.options.map((o) => o.trim()).filter(Boolean),
			}));

			if (questions.some((q) => !q.question || q.options.length === 0)) {
				const details: AskUserDetails = { results: [], cancelled: true };
				return {
					content: [
						{ type: "text", text: "Error: every question needs non-empty text and at least one option" },
					],
					details,
				};
			}

			if (!ctx.hasUI) {
				const details: AskUserDetails = { results: [], cancelled: true };
				return {
					content: [{ type: "text", text: "Error: ask_user requires interactive UI" }],
					details,
				};
			}

			const dialogOpts = signal ? { signal } : undefined;
			const results: QuestionResult[] = [];

			for (let i = 0; i < questions.length; i++) {
				const { question, options } = questions[i];
				const title = questions.length > 1 ? `(${i + 1}/${questions.length}) ${question}` : question;

				const choice = await ctx.ui.select(title, [...options, CUSTOM_LABEL], dialogOpts);

				if (choice === undefined) {
					results.push({ question, options, answer: null, wasCustom: false, cancelled: true });
					break;
				}

				if (choice === CUSTOM_LABEL) {
					const custom = await ctx.ui.input(question, "Type your answer...", dialogOpts);
					const answer = custom?.trim();
					if (!answer) {
						results.push({ question, options, answer: null, wasCustom: true, cancelled: true });
						break;
					}
					results.push({ question, options, answer, wasCustom: true, cancelled: false });
					continue;
				}

				results.push({ question, options, answer: choice, wasCustom: false, cancelled: false });
			}

			const cancelled = results.some((r) => r.cancelled);
			const lines = results.map((r, i) => {
				const prefix = questions.length > 1 ? `${i + 1}. ${r.question} → ` : "";
				if (r.cancelled) {
					return `${prefix}[cancelled / no answer]`;
				}
				return `${prefix}${r.answer}${r.wasCustom ? " (custom)" : ""}`;
			});
			if (cancelled && results.length < questions.length) {
				lines.push(`(stopped: ${questions.length - results.length} remaining question(s) not asked)`);
			}

			const details: AskUserDetails = { results, cancelled };
			return {
				content: [{ type: "text", text: `User answered:\n${lines.join("\n")}` }],
				details,
			};
		},
	});
}
