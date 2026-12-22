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
	DropdownMenuItem,
	DropdownMenuSeparator,
	FailureAlert,
	OverflowMenu,
	Skeleton,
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
		<div className="relative overflow-x-auto rounded-md border border-border bg-card">
			<table className="w-full text-left text-dense">
				<thead className="border-b border-border text-xs text-muted-foreground">
					<tr>
						<th scope="col" className="px-3 py-2 font-medium">
							Email
						</th>
						<th scope="col" className="px-3 py-2 font-medium">
							Created
						</th>
						<th scope="col" className="px-3 py-2 font-medium">
							Last sign-in
						</th>
						<th scope="col" className="px-3 py-2 font-medium">
							Sessions
						</th>
						<th scope="col" className="px-3 py-2 font-medium">
							Status
						</th>
						<th scope="col" className="w-12 px-1 py-2">
							<span className="sr-only">Actions</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{people.map((person) => (
						<tr
							key={person.userId}
							className="border-b border-border last:border-b-0"
						>
							<td className="px-3 py-1 text-foreground">
								{person.email}
								{person.isCaller && (
									<span className="text-muted-foreground"> (you)</span>
								)}
							</td>
							<td className="px-3 py-1 text-muted-foreground">
								{formatPersonDate(person.createdAt, now)}
							</td>
							<td className="px-3 py-1 text-muted-foreground">
								{formatPersonDate(person.lastSignInAt, now)}
							</td>
							<td className="px-3 py-1 tabular-nums text-muted-foreground">
								{person.sessionCount}
							</td>
							<td
								className={
									person.status === "Disabled"
										? "px-3 py-1 text-destructive"
										: "px-3 py-1 text-muted-foreground"
								}
							>
								{person.status}
							</td>
							<td className="px-1 py-1">
								<PersonMenu
									person={person}
									busy={busy}
									linkShown={linkShown}
									onPick={(action) => onPick(action, person)}
								/>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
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
