import{j as a,r as p}from"./iframe-AD56Mv96.js";import{S as u}from"./search-chip-input-DpKnQR0-.js";import"./preload-helper-PPVm8Dsz.js";import"./search-DUY0oCOL.js";import"./createLucideIcon-B59oU-0Y.js";import"./x-CbrOED-o.js";import"./cn-9uPUWyqs.js";import"./overlay-scope-BRJUvppS.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-CQZoAGh1.js";import"./suggest-combobox-B9JnjCgO.js";import"./combobox-CrkyKyGc.js";import"./input-group-D81Jc0ev.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./check-DNgOmhZJ.js";import"./chevron-down-TJalW0cz.js";import"./FloatingRootStore-DovCMPBO.js";import"./visuallyHidden-BI2aS7uD.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./ItemIndicator-CAYfonMY.js";import"./getHighlightReason-qDOFoZg3.js";import"./stringifyLocale-BMPUsiav.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useScrollLock-CWDnd4AD.js";import"./scrollable-BdVRJQ9z.js";import"./usePositioner-CPTzMfe3.js";const{expect:n,userEvent:m,within:x}=__STORYBOOK_MODULE_TEST__,J={title:"Mail/Search",component:u,parameters:{layout:"padded"}},b=()=>{const[i,e]=p.useState([d]),[s,o]=p.useState(""),c=v.filter(t=>!i.some(r=>r.id===t.id));return a.jsxs("div",{className:"flex w-full max-w-2xl flex-col gap-3",children:[a.jsx(u,{chips:i,onRemoveChip:t=>e(r=>r.filter(h=>h.id!==t)),value:s,onChange:o,onClear:()=>o(""),globalFocusKey:!1}),c.length>0&&a.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[a.jsx("span",{className:"text-xs text-faint",children:"Add filter:"}),c.map(t=>a.jsx("button",{type:"button",onClick:()=>e(r=>[...r,t]),className:"rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-card",children:t.label},t.id))]}),a.jsx("p",{className:"max-w-prose text-xs leading-relaxed text-faint",children:"One tab stop. From the text: Backspace or ArrowLeft at the very start moves onto the last chip, Shift+Tab steps back into the chips. On a chip: Backspace or Delete removes it, Left/Right walk the chips, ArrowRight past the last one returns to the text. After a removal focus lands on the chip that took its place, else the previous one, else the text."})]})},d={id:"in:spam",label:"in:spam",tone:"scope"},v=[{id:"from:acme",label:"from:acme"},{id:"has:attachment",label:"has:attachment"},{id:"is:unread",label:"is:unread"},{id:"before:2026-01-01",label:"before:2026-01-01"}],l={render:()=>a.jsx(b,{}),play:async({canvasElement:i})=>{const e=x(i),s=e.getByRole("textbox",{name:"Search mail"}),o=()=>e.queryByRole("button",{name:"Clear search"});await n(o()).not.toBeInTheDocument(),await m.type(s,"invoice"),await n(o()).toBeVisible(),await m.click(e.getByRole("button",{name:"Clear search"})),await n(s).toHaveValue(""),await n(o()).not.toBeInTheDocument(),await n(e.getByRole("gridcell",{name:d.label})).toBeVisible()}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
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
}`,...l.parameters?.docs?.source}}};const W=["ClearTypedQuery"];export{l as ClearTypedQuery,W as __namedExportsOrder,J as default};
