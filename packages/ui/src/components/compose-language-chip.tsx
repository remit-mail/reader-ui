import { cn } from "../lib/cn.js";
import {
	browserSpellcheckHelp,
	languageChipLabel,
	languageLabel,
} from "../lib/compose-language.js";
import { useOverlayOpen } from "../lib/overlay-scope.js";
import { Button } from "./ui/button.js";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu.js";
import type { ComposeLanguageSource } from "./use-compose-language.js";

const sourceNote: Record<ComposeLanguageSource, string> = {
	account: "the account default",
	detected: "detected from what you wrote",
	manual: "chosen for this message",
};

export interface ComposeLanguageChipProps {
	/** The BCP 47 tag the message is currently being written in. */
	language: string;
	/** The account's configured tags — the menu, and detection's candidate set. */
	languages: readonly string[];
	/**
	 * Where the tag came from. The control changes under the user while they
	 * type, so its name says whether the value was guessed, chosen or inherited
	 * from the account rather than leaving two letters to stand for all three.
	 */
	source: ComposeLanguageSource;
	onSelect: (tag: string) => void;
	/**
	 * The sentence naming where the browser keeps its dictionary setting.
	 * Derived from the user agent when absent.
	 */
	helpText?: string;
}

/**
 * The language control at the right of the compose toolbar: two letters, the
 * language in full to a screen reader, and a menu of the account's languages.
 *
 * Nothing here claims to change spellchecking. In Chrome and Safari the
 * underlines do not move — only the sentence at the foot of the menu names the
 * setting that does, and it names it as the browser's, not the app's.
 */
export const ComposeLanguageChip = ({
	language,
	languages,
	source,
	onSelect,
	helpText,
}: ComposeLanguageChipProps) => {
	const menu = useOverlayOpen("compose-language");

	return (
		<DropdownMenu {...menu}>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						aria-label={`Message language: ${languageLabel(language)}, ${sourceNote[source]}`}
						data-testid="compose-language-chip"
						data-language={language}
						data-language-source={source}
						className={cn(
							"min-h-11 min-w-11 shrink-0 px-2 font-medium",
							language !== languages[0] && "tint [--c:var(--fabric-accent)]",
						)}
					/>
				}
			>
				{languageChipLabel(language)}
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				aria-label="Message language"
				data-testid="compose-language-menu"
				className="w-64"
			>
				<DropdownMenuRadioGroup value={language} onValueChange={onSelect}>
					{languages.map((tag) => (
						<DropdownMenuRadioItem
							key={tag}
							value={tag}
							lang={tag}
							closeOnClick
							className="min-h-11 desktop:min-h-8"
						>
							{languageLabel(tag)}
							<span className="ml-auto text-xs text-faint">
								{languageChipLabel(tag)}
							</span>
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
				<p
					data-testid="compose-language-help"
					className="mt-1 border-t border-border px-1.5 pb-1 pt-2 text-xs text-muted-foreground"
				>
					{helpText ?? browserSpellcheckHelp(navigator.userAgent)}
				</p>
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
