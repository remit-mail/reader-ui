/** Who an event's invitations go out from, and who can be invited. */
import {
	addressOperationsSearchAddressesOptions,
	configOperationsGetConfigOptions,
	userSettingsOperationsGetUserSettingsOptions,
	userSettingsOperationsUpdateUserSettingsMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { CalendarSender, GuestSuggestion } from "@remit/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useDebouncedValue } from "../useDebouncedValue";

export interface CalendarSenders {
	senders: CalendarSender[];
	/**
	 * The account the editor starts on: the default sender in effect, as the
	 * settings API answers it. Absent while it loads, or when no account sends mail.
	 */
	defaultSenderId: string | undefined;
	setDefaultSender: (accountId: string) => Promise<void>;
}

/** The reader's accounts that can send mail, and the default one. */
export function useCalendarSenders(): CalendarSenders {
	const queryClient = useQueryClient();
	const { data } = useQuery({
		...configOperationsGetConfigOptions(),
		staleTime: 60_000,
	});
	const { data: settings } = useQuery(
		userSettingsOperationsGetUserSettingsOptions(),
	);
	const update = useMutation(
		userSettingsOperationsUpdateUserSettingsMutation(),
	);
	const senders = useMemo(
		() =>
			(data?.accounts ?? [])
				.filter((account) => account.syncedServices.includes("Mail"))
				.map((account) => ({
					accountId: account.accountId,
					email: account.email,
				})),
		[data?.accounts],
	);
	const defaultSenderId = settings?.defaultInvitationSenderAccountId;
	const setDefaultSender = useCallback(
		async (accountId: string) => {
			await update.mutateAsync({
				body: { defaultInvitationSenderAccountId: accountId },
			});
			await queryClient.invalidateQueries({
				queryKey: userSettingsOperationsGetUserSettingsOptions().queryKey,
			});
		},
		[update, queryClient],
	);
	return { senders, defaultSenderId, setDefaultSender };
}

const MIN_QUERY = 2;

/** Contacts matching what is typed in a Guests field, as the composer finds them. */
export function useGuestSuggestions(query: string): {
	suggestions: GuestSuggestion[];
	/** The answer for what is typed is still on its way. */
	pending: boolean;
} {
	const typed = query.trim();
	const debounced = useDebouncedValue(typed, 200);
	const { data, isLoading } = useQuery({
		...addressOperationsSearchAddressesOptions({
			query: { q: debounced, limit: 8 },
		}),
		enabled: debounced.length >= MIN_QUERY,
	});
	// The last text's contacts go as soon as the text changes.
	const items = typed === debounced ? data?.items : undefined;
	const suggestions = useMemo(
		() =>
			(items ?? []).map((address) => ({
				email: address.normalizedEmail,
				name: address.displayName ?? "",
			})),
		[items],
	);
	return {
		suggestions,
		pending: typed.length >= MIN_QUERY && (typed !== debounced || isLoading),
	};
}
