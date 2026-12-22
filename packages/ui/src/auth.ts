import type { ComponentProps } from "react";
import type { Alert } from "./components/ui/alert.js";
import type { Input } from "./components/ui/input.js";

export { AuthCard, type AuthCardProps } from "./components/auth-card.js";
export { ButtonLink, type ButtonLinkProps } from "./components/button-link.js";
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
export { Checkbox } from "./components/ui/checkbox.js";
export {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "./components/ui/field.js";
export { Input } from "./components/ui/input.js";
export {
	PasswordInput,
	type PasswordInputProps,
} from "./components/ui/password-input.js";

export type InputProps = ComponentProps<typeof Input>;
export type BannerTone = NonNullable<ComponentProps<typeof Alert>["variant"]>;
