import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { CircleCheck, CircleQuestionMark, Info } from "../icons.js";
import { stepsAround } from "../lib/flow-steps.js";
import { useOverlayScope } from "../lib/overlay-scope.js";
import { type FolderTreeNode, FolderTreePicker } from "./folder-tree-picker.js";
import type { RescueCandidate } from "./rescue-candidate-row.js";
import {
	groupRescueCandidatesBySender,
	type RescueSenderGroup,
	RescueSenderGroupRow,
} from "./rescue-sender-group.js";
import { Wizard, type WizardStep } from "./shell/Wizard.js";
import { Alert, AlertDescription } from "./ui/alert.js";
import { Button } from "./ui/button.js";
import { WizardOverlay } from "./wizard-overlay.js";

type Step = "review" | "destination" | "done";

const STEPS: Record<Step, WizardStep> = {
	review: {
		title: "Messages",
		description: "These look safe: we can verify who sent them.",
	},
	destination: {
		title: "Destination",
		description: "Pick a folder, then we move them out of Spam.",
	},
	done: { title: "Done", description: "Where the messages went." },
};
const STEP_ORDER: readonly Step[] = ["review", "destination", "done"];

export interface RescueFromSpamFlowProps {
	open: boolean;
	/** Suspected-safe messages, already shaped and explained by the app. */
	candidates: RescueCandidate[];
	/** Where the move lands unless the user picks another folder. */
	defaultDestinationId: string;
	/** Folders the user can send the rescued mail to. */
	availableFolders: FolderTreeNode[];
	/** The account's hierarchy separator, which the tree nests on. */
	delimiter?: string;
	/** Run the move. The flow shows the done state right after. */
	onConfirmMove: (messageIds: string[], destinationId: string) => void;
	/** Close the flow without moving anything. */
	onCancel: () => void;
}

const plural = (n: number): string => (n === 1 ? "message" : "messages");

/**
 * Plain-language scope line shown before the move commits, so the user sees
 * exactly what happens and that it is a one-off — never an ongoing rule.
 */
export const rescueMoveConsequence = (
	count: number,
	destinationLabel: string,
): string =>
	`Moves ${count === 1 ? "this message" : `these ${count} ${plural(count)}`} out of Spam to ${destinationLabel} now. Nothing later.`;

const folderLabel = (folders: FolderTreeNode[], id: string): string =>
	folders.find((f) => f.id === id)?.label ?? "Inbox";

function ExplainWhy() {
	return (
		<Alert role="status">
			<Info aria-hidden="true" />
			<AlertDescription>
				We list a message here only when we can confirm the sender is who they
				say — usually someone you've emailed before, write to often, or a
				service that consistently checks out. We never guess from words in the
				subject. Anything we can't confirm stays in Spam.
			</AlertDescription>
		</Alert>
	);
}

function ReviewStep({
	candidates,
	selected,
	onToggle,
	onToggleGroup,
	onSelectAll,
	onSelectNone,
}: {
	candidates: RescueCandidate[];
	selected: Set<string>;
	onToggle: (id: string) => void;
	onToggleGroup: (group: RescueSenderGroup, nextSelected: boolean) => void;
	onSelectAll: () => void;
	onSelectNone: () => void;
}) {
	const [showWhy, setShowWhy] = useState(false);
	const groups = useMemo(
		() => groupRescueCandidatesBySender(candidates),
		[candidates],
	);
	return (
		<>
			<div>
				<p className="text-sm">
					Uncheck any sender that belongs in Spam, or open a sender to pick
					individual messages.
				</p>
				<Button
					variant="ghost"
					size="sm"
					aria-expanded={showWhy}
					onClick={() => setShowWhy((v) => !v)}
					className="mt-2 -ml-2.5"
				>
					<CircleQuestionMark />
					Why these?
				</Button>
				{showWhy && (
					<div className="mt-2">
						<ExplainWhy />
					</div>
				)}
			</div>

			<div>
				<div className="flex flex-wrap items-center justify-between gap-x-3 pb-1.5">
					<span className="text-xs font-medium text-muted-foreground">
						{`${selected.size} of ${candidates.length} selected · ${groups.length} ${groups.length === 1 ? "sender" : "senders"}`}
					</span>
					<span className="flex gap-1">
						<Button variant="ghost" size="sm" onClick={onSelectAll}>
							Select all
						</Button>
						<Button variant="ghost" size="sm" onClick={onSelectNone}>
							Select none
						</Button>
					</span>
				</div>
				<div className="divide-y divide-border overflow-hidden rounded-lg bg-card shadow-soft">
					{groups.map((group) => (
						<RescueSenderGroupRow
							key={group.key}
							group={group}
							selected={selected}
							onToggleGroup={onToggleGroup}
							onToggleMessage={onToggle}
						/>
					))}
				</div>
			</div>
		</>
	);
}

function DestinationStep({
	count,
	folders,
	delimiter,
	destination,
	onPick,
}: {
	count: number;
	folders: FolderTreeNode[];
	delimiter?: string;
	destination: string;
	onPick: (id: string) => void;
}) {
	const [picking, setPicking] = useState(false);

	return (
		<>
			{picking ? (
				<div className="flex overflow-hidden rounded-lg border border-border bg-card">
					{/* Picking a folder also opens it, so the tree stays up: closing
					    on the first tap would put anything nested out of reach. The
					    consequence line below states the destination as it changes. */}
					<FolderTreePicker
						folders={folders}
						selectedId={destination}
						delimiter={delimiter}
						onSelect={onPick}
						onCancel={() => setPicking(false)}
					/>
				</div>
			) : (
				<div>
					<p className="text-xs text-muted-foreground">Destination</p>
					<p className="mt-0.5 text-sm font-medium">
						{folderLabel(folders, destination)}
					</p>
					<Button
						variant="secondary"
						size="sm"
						onClick={() => setPicking(true)}
						className="mt-3"
					>
						Move to a different folder
					</Button>
				</div>
			)}
			<p className="text-sm text-muted-foreground">
				{rescueMoveConsequence(count, folderLabel(folders, destination))}
			</p>
		</>
	);
}

function DoneStep({
	count,
	destinationLabel,
}: {
	count: number;
	destinationLabel: string;
}) {
	return (
		<div className="flex items-start gap-3">
			<CircleCheck className="size-6 shrink-0 text-success" aria-hidden />
			<div>
				<p className="text-sm font-medium">
					{`Moved ${count} ${plural(count)} out of Spam.`}
				</p>
				<p className="text-sm text-muted-foreground">
					{`You'll find them in ${destinationLabel}.`}
				</p>
			</div>
		</div>
	);
}

/**
 * Review-and-rescue flow for messages that landed in Spam but come from senders
 * we can verify. Presentational and fully driven: the app supplies candidates,
 * folders and the move callback; the wizard owns only selection and step state.
 *
 * Pre-selects every candidate, supports select-all / none, explains "why these"
 * on demand, states the move's scope as a one-off consequence, and always
 * offers a way back before committing.
 */
export function RescueFromSpamFlow({
	open,
	candidates,
	defaultDestinationId,
	availableFolders,
	delimiter,
	onConfirmMove,
	onCancel,
}: RescueFromSpamFlowProps) {
	const [step, setStep] = useState<Step>("review");
	const [selected, setSelected] = useState<Set<string>>(() =>
		open ? new Set(candidates.map((c) => c.id)) : new Set(),
	);
	const [destination, setDestination] = useState(defaultDestinationId);
	const [movedCount, setMovedCount] = useState(0);

	const wasOpen = useRef(false);
	useEffect(() => {
		if (open && !wasOpen.current) {
			setStep("review");
			setSelected(new Set(candidates.map((c) => c.id)));
			setDestination(defaultDestinationId);
			setMovedCount(0);
		}
		wasOpen.current = open;
	}, [open, candidates, defaultDestinationId]);

	const selectedCount = selected.size;

	const toggle = (id: string) => {
		setSelected((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const toggleGroup = (group: RescueSenderGroup, nextSelected: boolean) => {
		setSelected((prev) => {
			const next = new Set(prev);
			for (const message of group.messages) {
				if (nextSelected) next.add(message.id);
				else next.delete(message.id);
			}
			return next;
		});
	};

	const move = () => {
		const ids = Array.from(selected);
		setMovedCount(ids.length);
		onConfirmMove(ids, destination);
		setStep("done");
	};

	useOverlayScope({ id: "rescue-from-spam", open });

	if (!open) return null;

	const activeStep = STEP_ORDER.indexOf(step);
	const actions: Record<Step, ReactNode> = {
		review: (
			<Button
				onClick={() => setStep("destination")}
			>{`Continue with ${selectedCount} ${plural(selectedCount)}`}</Button>
		),
		destination: (
			<>
				<Button variant="secondary" onClick={() => setStep("review")}>
					Back
				</Button>
				<Button onClick={move}>{`Move ${selectedCount} out of Spam`}</Button>
			</>
		),
		done: <Button onClick={onCancel}>Done</Button>,
	};

	return (
		<WizardOverlay label="Rescue from Spam" onEscape={onCancel}>
			<Wizard
				title="Rescue from Spam"
				steps={stepsAround(
					STEP_ORDER.map((id) => STEPS[id]),
					activeStep,
					step === "done",
				)}
				activeStep={activeStep}
				onStepChange={(index) => setStep(STEP_ORDER[index])}
				onExit={onCancel}
				actions={actions[step]}
			>
				<div className="flex max-w-xl flex-col gap-4">
					{step === "review" && (
						<ReviewStep
							candidates={candidates}
							selected={selected}
							onToggle={toggle}
							onToggleGroup={toggleGroup}
							onSelectAll={() =>
								setSelected(new Set(candidates.map((c) => c.id)))
							}
							onSelectNone={() => setSelected(new Set())}
						/>
					)}
					{step === "destination" && (
						<DestinationStep
							count={selectedCount}
							folders={availableFolders}
							delimiter={delimiter}
							destination={destination}
							onPick={setDestination}
						/>
					)}
					{step === "done" && (
						<DoneStep
							count={movedCount}
							destinationLabel={folderLabel(availableFolders, destination)}
						/>
					)}
				</div>
			</Wizard>
		</WizardOverlay>
	);
}
