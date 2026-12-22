import type { ComponentProps } from "react";
import type { Alert } from "./components/ui/alert.js";

export { AuthCard, type AuthCardProps } from "./components/auth-card.js";
export { ButtonLink, type ButtonLinkProps } from "./components/button-link.js";
export { Checkbox, type CheckboxProps } from "./components/checkbox.js";
export {
	FieldLabel,
	type FieldLabelProps,
} from "./components/field-label.js";
export {
	Input,
	type InputProps,
	type InputVariant,
} from "./components/input.js";
export {
	PasswordInput,
	type PasswordInputProps,
} from "./components/password-input.js";
// The login app imports these names.
export {
	SidePanel as Dialog,
	type SidePanelProps as DialogProps,
} from "./components/side-panel.js";
export {
	Alert as Banner,
	AlertDescription,
	AlertTitle,
} from "./components/ui/alert.js";
export { Button } from "./components/ui/button.js";
export { Card } from "./components/ui/card.js";

export type BannerTone = NonNullable<ComponentProps<typeof Alert>["variant"]>;
