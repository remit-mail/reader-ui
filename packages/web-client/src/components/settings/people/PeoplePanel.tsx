import { peopleOperationsListPeopleQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	peopleOperationsCreatePasswordReset,
	peopleOperationsSignOutPerson,
	peopleOperationsUpdatePerson,
} from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapPeopleListResponse,
	RemitImapPerson,
	RemitImapStepUpAction,
} from "@remit/api-http-client/types.gen.ts";
import {
	Alert,
	AlertDescription,
	CardTable,
	cn,
	DropdownMenuItem,
	DropdownMenuSeparator,
	FailureAlert,
	OverflowMenu,
	Skeleton,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@remit/ui";
import { Ellipsis, Info } from "@remit/ui/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { usePeople } from "../../../hooks/usePeople";
import {
	formatPersonDate,
	peopleFailureReason,
	peopleReportHref,
} from "../../../lib/people";
import { ResetLink } from "./ResetLink";

interface ActionFailure {
	title: string;
	reason: string;
	error: unknown;
}

interface IssuedLink {
	email: string;
	resetUrl: string;
}

const LIST_FAILED = "The list of people did not load";

function ActionFailedBanner({ failure }: { failure: ActionFailure }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		ref.current?.focus();
	}, []);

	return (
		<FailureAlert
			ref={ref}
			tabIndex={-1}
			className="outline-none"
			title={failure.title}
			error={failure.reason}
			reportHref={peopleReportHref(failure.title, failure.error)}
		/>
	);
}

function PersonMenu({
	person,
	onPick,
	busy,
	linkShown,
}: {
	busy: boolean;
	/** A reset link is on screen. A second one would replace it unsaved. */
	linkShown: boolean;
	person: RemitImapPerson;
	onPick: (action: RemitImapStepUpAction) => void;
}) {
	const disabled = person.status === "Disabled";
	return (
		<OverflowMenu
			label={`Actions for ${person.email}`}
			icon={<Ellipsis className="size-4" />}
		>
			<DropdownMenuItem disabled={busy} onClick={() => onPick("SignOut")}>
				Sign out everywhere
			</DropdownMenuItem>
			<DropdownMenuItem
				disabled={busy || linkShown}
				onClick={() => onPick("ResetPassword")}
			>
				<span className="flex flex-col">
					<span>Reset password</span>
					{linkShown && (
						<span className="text-xs text-faint">
							Finish with the current link first
						</span>
					)}
				</span>
			</DropdownMenuItem>
			<DropdownMenuSeparator />
			{disabled ? (
				<DropdownMenuItem disabled={busy} onClick={() => onPick("Enable")}>
					Enable
				</DropdownMenuItem>
			) : (
				<DropdownMenuItem
					onClick={() => onPick("Disable")}
					disabled={busy || person.isCaller}
					variant={person.isCaller ? "default" : "destructive"}
				>
					<span className="flex flex-col">
						<span>Disable</span>
						{person.isCaller && (
							<span className="text-xs text-faint">Not your own account</span>
						)}
					</span>
				</DropdownMenuItem>
			)}
		</OverflowMenu>
	);
}

function PeopleTable({
	people,
	onPick,
	busy,
	linkShown,
}: {
	busy: boolean;
	/** A reset link is on screen. A second one would replace it unsaved. */
	linkShown: boolean;
	people: readonly RemitImapPerson[];
	onPick: (action: RemitImapStepUpAction, person: RemitImapPerson) => void;
}) {
	const now = new Date();
	return (
		<CardTable>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Email</TableHead>
						<TableHead>Created</TableHead>
						<TableHead>Last sign-in</TableHead>
						<TableHead>Sessions</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>
							<span className="sr-only">Actions</span>
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{people.map((person) => (
						<TableRow key={person.userId}>
							<TableCell data-label="Email" data-phone="primary">
								<span>
									{person.email}
									{person.isCaller && (
										<span className="text-muted-foreground"> (you)</span>
									)}
								</span>
							</TableCell>
							<TableCell data-label="Created">
								{formatPersonDate(person.createdAt, now)}
							</TableCell>
							<TableCell data-label="Last sign-in">
								{formatPersonDate(person.lastSignInAt, now)}
							</TableCell>
							<TableCell data-label="Sessions" className="tabular-nums">
								{person.sessionCount}
							</TableCell>
							<TableCell
								data-label="Status"
								className={cn(
									person.status === "Disabled" && "text-destructive",
								)}
							>
								{person.status}
							</TableCell>
							<TableCell data-label="Actions" data-phone="summary">
								<PersonMenu
									person={person}
									busy={busy}
									linkShown={linkShown}
									onPick={(action) => onPick(action, person)}
								/>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</CardTable>
	);
}

export function PeoplePanel() {
	const people = usePeople();
	const queryClient = useQueryClient();
	const mutation = useMutation({
		gcTime: 0,
		mutationFn: async ({
			action,
			person,
		}: {
			action: RemitImapStepUpAction;
			person: RemitImapPerson;
		}) => {
			const path = { userId: person.userId };
			if (action === "SignOut") {
				const { data } = await peopleOperationsSignOutPerson({
					path,
					throwOnError: true,
				});
				return { person: data, resetUrl: undefined };
			}
			if (action === "ResetPassword") {
				const { data } = await peopleOperationsCreatePasswordReset({
					path,
					throwOnError: true,
				});
				return { person: data.person, resetUrl: data.resetUrl };
			}
			const { data } = await peopleOperationsUpdatePerson({
				path,
				body: {
					status: action === "Disable" ? "Disabled" : "Active",
				},
				throwOnError: true,
			});
			return { person: data, resetUrl: undefined };
		},
		onSuccess: ({ person }) => {
			queryClient.setQueryData<RemitImapPeopleListResponse>(
				peopleOperationsListPeopleQueryKey(),
				(list) =>
					list
						? {
								people: list.people.map((candidate) =>
									candidate.userId === person.userId ? person : candidate,
								),
							}
						: list,
			);
		},
	});
	const [failure, setFailure] = useState<ActionFailure | null>(null);
	const [resetLink, setResetLink] = useState<IssuedLink | null>(null);

	if (people.isPending) {
		return (
			<Skeleton className="h-24" aria-busy="true" aria-label="Loading people" />
		);
	}

	if (people.unavailable) {
		return (
			<Alert role="status">
				<Info aria-hidden="true" />
				<AlertDescription>{peopleFailureReason(people.error)}</AlertDescription>
			</Alert>
		);
	}

	if (people.isError) {
		return (
			<FailureAlert
				title={`${LIST_FAILED}.`}
				error={peopleFailureReason(people.error)}
				onRetry={() => void people.refetch()}
				retryLabel="Try again"
				reportHref={peopleReportHref(LIST_FAILED, people.error)}
			/>
		);
	}

	const pick = (action: RemitImapStepUpAction, person: RemitImapPerson) => {
		if (mutation.isPending) return;
		setFailure(null);
		mutation.mutate(
			{ action, person },
			{
				onSuccess: (result) => {
					if (result.resetUrl)
						setResetLink({ email: person.email, resetUrl: result.resetUrl });
				},
				onError: (error) => {
					setFailure({
						title: {
							Disable: `Couldn't disable ${person.email}`,
							Enable: `Couldn't enable ${person.email}`,
							SignOut: `Couldn't sign ${person.email} out`,
							ResetPassword: `Couldn't make a reset link for ${person.email}`,
						}[action],
						reason: peopleFailureReason(error),
						error,
					});
				},
			},
		);
	};

	return (
		<div className="space-y-4">
			{failure && <ActionFailedBanner failure={failure} />}
			{resetLink && (
				<ResetLink
					email={resetLink.email}
					resetUrl={resetLink.resetUrl}
					onDone={() => {
						setResetLink(null);
						mutation.reset();
					}}
				/>
			)}
			<PeopleTable
				people={people.data.people}
				onPick={pick}
				busy={mutation.isPending}
				linkShown={resetLink !== null}
			/>
		</div>
	);
}
