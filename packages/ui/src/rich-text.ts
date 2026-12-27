/**
 * The compose writing surfaces and nothing else. Their own entry point so an
 * app can load them on demand: reached through the package barrel they would
 * land in whichever chunk already imports `@remit/ui`, which is every screen.
 */

export {
	ComposeBody,
	type ConversionFailure,
} from "./components/compose-body.js";
export { ComposeLanguageChip } from "./components/compose-language-chip.js";
export {
	type ComposeBodyMode,
	ComposeModeToggle,
} from "./components/compose-mode-toggle.js";
export type {
	InlineImagePlacement,
	InlineImages,
} from "./components/rich-text-inline-images.js";
export type {
	ProviderStatus,
	SpellcheckOptions,
} from "./components/rich-text-spellcheck.js";
export type {
	ComposeInsertion,
	RichTextValue,
} from "./components/rich-text-value.js";
export type {
	ComposeLanguageSource,
	ComposeLanguageState,
} from "./components/use-compose-language.js";
