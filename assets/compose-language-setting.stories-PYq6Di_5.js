import{r as g,j as p}from"./iframe-CupnK-LR.js";import{C as l}from"./compose-language-setting-e-AyDnb8.js";import"./preload-helper-PPVm8Dsz.js";import"./star-oWyN1JBF.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./compose-language-VEsryxiM.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./select-DvjMC_9U.js";import"./chevron-down-O21KVgeM.js";import"./check-DbeHJhw9.js";import"./chevron-up-BKWXEfJI.js";import"./visuallyHidden-BsIGJQ4u.js";import"./ItemIndicator-BC0-MIHU.js";import"./useBaseUiId-C9QItP5R.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./isElementDisabled-CwHw_lZC.js";import"./useControlled-B6t5pF-q.js";import"./useLabelableId-D3YjW1W8.js";import"./useValueChanged-CsFUmF2L.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollEdges-P7OyAcRq.js";import"./clamp-DyuOe9kr.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./inertValue-C8JTnffY.js";import"./CompositeList-CKemDRWv.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";const{expect:o,screen:d,userEvent:m,within:c}=__STORYBOOK_MODULE_TEST__,u=({initial:e=["nl","en"]})=>{const[a,s]=g.useState(e);return p.jsx("div",{className:"w-[420px] rounded-md border border-border bg-background p-4",children:p.jsx(l,{value:a,onChange:s})})},oe={title:"Design System/Settings/ComposeLanguages",component:u,parameters:{layout:"centered",docs:{description:{component:`The account's writing languages, in settings. One list doing two jobs: the
menu the composer's chip offers, and the set detection chooses inside — which
is what keeps detection accurate on a single sentence.`}}}},i={name:"Two configured languages",args:{}},t={name:"The last language stays",args:{initial:["nl"]},play:async({canvasElement:e})=>{await o(c(e).getByRole("button",{name:"Remove Nederlands"})).toBeDisabled()}},r={name:"Adding one from the list",args:{initial:["nl"]},play:async({canvasElement:e})=>{const a=c(e);await m.click(a.getByRole("combobox",{name:"Add a language"})),await m.click(await d.findByRole("option",{name:"Deutsch"})),await o(a.getByTestId("compose-language-row-de")).toBeVisible(),await o(a.getByRole("button",{name:"Remove Nederlands"})).toBeEnabled()}},n={name:"Promoting a language to the default",args:{initial:["nl","en","de"]},play:async({canvasElement:e})=>{const a=c(e);await m.click(a.getByRole("button",{name:"Write new messages in English by default"}));const s=e.querySelectorAll("[data-testid^=compose-language-row-]");await o(s[0]).toHaveAttribute("data-testid","compose-language-row-en"),await o(s[0]).toHaveTextContent("Default")}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "Two configured languages",
  args: {}
}`,...i.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  name: "The last language stays",
  args: {
    initial: ["nl"]
  },
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByRole("button", {
      name: "Remove Nederlands"
    })).toBeDisabled();
  }
}`,...t.parameters?.docs?.source},description:{story:"The last language cannot be removed: an empty list is a chip with no menu.",...t.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Adding one from the list",
  args: {
    initial: ["nl"]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("combobox", {
      name: "Add a language"
    }));
    await userEvent.click(await screen.findByRole("option", {
      name: "Deutsch"
    }));
    await expect(canvas.getByTestId("compose-language-row-de")).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Remove Nederlands"
    })).toBeEnabled();
  }
}`,...r.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "Promoting a language to the default",
  args: {
    initial: ["nl", "en", "de"]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Write new messages in English by default"
    }));
    const rows = canvasElement.querySelectorAll("[data-testid^=compose-language-row-]");
    await expect(rows[0]).toHaveAttribute("data-testid", "compose-language-row-en");
    await expect(rows[0]).toHaveTextContent("Default");
  }
}`,...n.parameters?.docs?.source},description:{story:"The first entry is what a new message opens on, and it can be moved.",...n.parameters?.docs?.description}}};const se=["TwoLanguages","OneLanguageCannotBeEmptied","AddingALanguage","ChangingTheDefault"];export{r as AddingALanguage,n as ChangingTheDefault,t as OneLanguageCannotBeEmptied,i as TwoLanguages,se as __namedExportsOrder,oe as default};
