import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import type { GuestEntry } from "../lib/guest-list.js";
import { CalendarGuestsField } from "./calendar-guests.js";
import { SuggestCombobox, type Suggestion } from "./suggest-combobox.js";
import { TimeZoneCombobox } from "./time-zone-combobox.js";
import { ComboboxInput } from "./ui/combobox.js";
import { Field, FieldLabel } from "./ui/field.js";

const meta: Meta = { title: "Primitives/Comboboxes" };
export default meta;

type Story = StoryObj;

const PEOPLE: Suggestion[] = [
	{
		value: "ada@northwind.example",
		label: "Ada Lovelace",
		hint: "ada@northwind.example",
	},
	{
		value: "grace@northwind.example",
		label: "Grace Hopper",
		hint: "grace@northwind.example",
	},
	{ value: "ops@northwind.example", source: "selected" },
];

const FreeText = () => {
	const [value, setValue] = useState("");
	return (
		<Field className="max-w-sm p-8">
			<FieldLabel htmlFor="combobox-sender">Sender</FieldLabel>
			<SuggestCombobox
				value={value}
				onValueChange={setValue}
				suggestions={PEOPLE.filter((person) =>
					`${person.label} ${person.value}`.toLowerCase().includes(value),
				)}
				onPick={(person) => setValue(person.value)}
				label="Known senders"
			>
				<ComboboxInput
					id="combobox-sender"
					showTrigger={false}
					placeholder="Name or address"
				/>
			</SuggestCombobox>
		</Field>
	);
};

/** The list completes what is typed. Any other text stays as it was typed. */
export const Suggestions: Story = {
	render: () => <FreeText />,
	play: async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText("Sender");
		await userEvent.type(input, "north");
		await expect(await screen.findByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect(input).toHaveValue("north");

		await userEvent.clear(input);
		await userEvent.type(input, "gra");
		await screen.findByRole("option", { name: /Grace Hopper/ });
		await userEvent.keyboard("{ArrowDown}{Enter}");
		await expect(input).toHaveValue("grace@northwind.example");
	},
};

const Guests = () => {
	const [guests, setGuests] = useState<GuestEntry[]>([]);
	const [query, setQuery] = useState("");
	return (
		<div className="max-w-sm p-8">
			<CalendarGuestsField
				value={guests}
				onChange={setGuests}
				suggestions={PEOPLE.filter(
					(person) => query.length > 1 && person.value.includes(query),
				).map(({ value, label = "" }) => ({ email: value, name: label }))}
				onQuery={setQuery}
			/>
		</div>
	);
};

/** Answers the lookup that is out, in the stories that hold it back. */
let answer = () => {};

const SlowGuests = () => {
	const [guests, setGuests] = useState<GuestEntry[]>([]);
	const [query, setQuery] = useState("");
	const [answered, setAnswered] = useState("");
	answer = () => setAnswered(query);
	const pending = query !== answered;
	return (
		<form
			className="max-w-sm p-8"
			onSubmit={() => {
				throw new Error("Enter in the Guests field saved the event");
			}}
		>
			<CalendarGuestsField
				value={guests}
				onChange={setGuests}
				suggestions={
					pending || query === ""
						? []
						: PEOPLE.filter((person) => person.value.includes(query)).map(
								({ value, label = "" }) => ({ email: value, name: label }),
							)
				}
				pending={pending}
				onQuery={setQuery}
			/>
			<button type="submit">Save</button>
		</form>
	);
};

/** An arrow and Enter before the contacts are there leave the text to wait for them. */
export const EventGuestsStillLoading: Story = {
	tags: ["!dev"],
	render: () => <SlowGuests />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const input = canvas.getByRole("combobox", { name: "Guests" });
		await userEvent.type(input, "ada{ArrowDown}{Enter}");
		await expect(input).toHaveValue("ada");
		await expect(canvas.queryByRole("listitem")).toBeNull();

		answer();
		await screen.findByRole("option", { name: /Ada Lovelace/ });
		await userEvent.keyboard("{ArrowDown}{Enter}");
		await expect(canvas.getByRole("listitem")).toHaveTextContent(
			"Ada Lovelace",
		);

		// A whole address needs no contact.
		await userEvent.type(input, "someone@elsewhere.example{ArrowDown}{Enter}");
		await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
	},
};

/** A pick and a typed address both become a guest; other text is named as wrong. */
export const EventGuests: Story = {
	render: () => <Guests />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const input = canvas.getByRole("combobox", { name: "Guests" });
		await userEvent.type(input, "grace");
		await userEvent.click(
			await screen.findByRole("option", { name: /Grace Hopper/ }),
		);
		// The list ignores the arrow keys while the last one fades out.
		await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
		await userEvent.type(input, "ada");
		await screen.findByRole("option", { name: /Ada Lovelace/ });
		await userEvent.keyboard("{ArrowDown}{Enter}");
		await userEvent.type(input, "someone@elsewhere.example{Enter}");
		await userEvent.type(input, "nobody,");
		await expect(
			canvas.getAllByRole("listitem").map((guest) => guest.textContent),
		).toEqual([
			"Grace Hopper",
			"Ada Lovelace",
			"someone@elsewhere.example",
			"nobody",
		]);
		await expect(canvas.getByRole("status")).toHaveTextContent(
			"nobody is not an email address.",
		);
	},
};

const Zones = () => {
	const [zone, setZone] = useState("Europe/Amsterdam");
	return (
		<Field className="max-w-sm p-8">
			<FieldLabel htmlFor="combobox-zone">Time zone</FieldLabel>
			<TimeZoneCombobox
				id="combobox-zone"
				zones={Intl.supportedValuesOf("timeZone")}
				value={zone}
				onChange={setZone}
			/>
		</Field>
	);
};

/** A press on the field takes the whole zone, so what is typed replaces it. */
export const TimeZoneChosen: Story = {
	tags: ["!dev"],
	render: () => <Zones />,
};

/** A pick takes the whole zone too, so the next city replaces it. */
export const TimeZones: Story = {
	render: () => <Zones />,
	play: async ({ canvasElement }) => {
		const input = within(canvasElement).getByLabelText("Time zone");
		await userEvent.clear(input);
		await userEvent.type(input, "lisbon");
		await userEvent.click(
			await screen.findByRole("option", { name: "Europe/Lisbon" }),
		);
		await expect(input).toHaveValue("Europe/Lisbon");

		await userEvent.keyboard("paris");
		await expect(input).toHaveValue("paris");
		await userEvent.click(
			await screen.findByRole("option", { name: "Europe/Paris" }),
		);
		await expect(input).toHaveValue("Europe/Paris");
	},
};
