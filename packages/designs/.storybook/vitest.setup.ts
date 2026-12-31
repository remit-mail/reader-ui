import { setProjectAnnotations } from "@storybook/react-vite";
import * as projectAnnotations from "./preview";
import "../../ui/.storybook/stay-on-page.ts";

setProjectAnnotations([projectAnnotations]);
