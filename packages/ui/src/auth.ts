import type { ComponentProps } from "react";
import type { Input } from "./components/ui/input.js";

export { AuthCard } from "./components/auth-card.js";
export { ButtonLink } from "./components/button-link.js";
// The login app imports these names.
export {
	Alert,
	AlertDescription,
	AlertTitle,
} from "./components/ui/alert.js";
export { Button } from "./components/ui/button.js";
export { Card } from "./components/ui/card.js";
export { Field, FieldLabel } from "./components/ui/field.js";
export { Input } from "./components/ui/input.js";
export { PasswordInput } from "./components/ui/password-input.js";

export type InputProps = ComponentProps<typeof Input>;
