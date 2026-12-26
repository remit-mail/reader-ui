import{j as a,r as c}from"./iframe-CupnK-LR.js";import{S as u}from"./search-chip-input-bQJ2l6O7.js";import"./preload-helper-PPVm8Dsz.js";import"./search-CoCkLMJ7.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./search-token-chip-QF92fE7R.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./suggest-combobox-BsxWuywc.js";import"./combobox-DLSHeyDg.js";import"./input-group-BMNfQXvW.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./check-DbeHJhw9.js";import"./chevron-down-O21KVgeM.js";import"./useControlled-B6t5pF-q.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollable-CA3ZeeTv.js";import"./DirectionContext-ABOZY7Yp.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";const{expect:n,userEvent:m,within:x}=__STORYBOOK_MODULE_TEST__,pe={title:"Mail/Search",component:u,parameters:{layout:"padded"}},b=()=>{const[i,e]=c.useState([d]),[s,o]=c.useState(""),p=v.filter(t=>!i.some(r=>r.id===t.id));return a.jsxs("div",{className:"flex w-full max-w-2xl flex-col gap-3",children:[a.jsx(u,{chips:i,onRemoveChip:t=>e(r=>r.filter(h=>h.id!==t)),value:s,onChange:o,onClear:()=>o(""),globalFocusKey:!1}),p.length>0&&a.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[a.jsx("span",{className:"text-xs text-faint",children:"Add filter:"}),p.map(t=>a.jsx("button",{type:"button",onClick:()=>e(r=>[...r,t]),className:"rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-card",children:t.label},t.id))]}),a.jsx("p",{className:"max-w-prose text-xs leading-relaxed text-faint",children:"One tab stop. From the text: Backspace or ArrowLeft at the very start moves onto the last chip, Shift+Tab steps back into the chips. On a chip: Backspace or Delete removes it, Left/Right walk the chips, ArrowRight past the last one returns to the text. After a removal focus lands on the chip that took its place, else the previous one, else the text."})]})},d={id:"in:spam",label:"in:spam",tone:"scope"},v=[{id:"from:acme",label:"from:acme"},{id:"has:attachment",label:"has:attachment"},{id:"is:unread",label:"is:unread"},{id:"before:2026-01-01",label:"before:2026-01-01"}],l={render:()=>a.jsx(b,{}),play:async({canvasElement:i})=>{const e=x(i),s=e.getByRole("textbox",{name:"Search mail"}),o=()=>e.queryByRole("button",{name:"Clear search"});await n(o()).not.toBeInTheDocument(),await m.type(s,"invoice"),await n(o()).toBeVisible(),await m.click(e.getByRole("button",{name:"Clear search"})),await n(s).toHaveValue(""),await n(o()).not.toBeInTheDocument(),await n(e.getByRole("gridcell",{name:d.label})).toBeVisible()}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <Interactive />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", {
      name: "Search mail"
    });
    const clear = () => canvas.queryByRole("button", {
      name: "Clear search"
    });
    await expect(clear()).not.toBeInTheDocument();
    await userEvent.type(input, "invoice");
    await expect(clear()).toBeVisible();
    await userEvent.click(canvas.getByRole("button", {
      name: "Clear search"
    }));
    await expect(input).toHaveValue("");
    await expect(clear()).not.toBeInTheDocument();
    await expect(canvas.getByRole("gridcell", {
      name: SCOPE.label
    })).toBeVisible();
  }
}`,...l.parameters?.docs?.source}}};const ce=["ClearTypedQuery"];export{l as ClearTypedQuery,ce as __namedExportsOrder,pe as default};
