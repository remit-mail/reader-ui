import{j as a,r as p}from"./iframe-DcQUd8TX.js";import{S as u}from"./search-chip-input-D5H2VDic.js";import"./preload-helper-PPVm8Dsz.js";import"./search-5Lkui7R1.js";import"./createLucideIcon-cebxmw7o.js";import"./x-BQ0EIaQU.js";import"./cn-IyxL_b2c.js";import"./overlay-scope-CzL74yMH.js";import"./keymap-dispatch-DTaqnLKC.js";const{expect:o,userEvent:m,within:x}=__STORYBOOK_MODULE_TEST__,O={title:"Mail/Search",component:u,parameters:{layout:"padded"}},b=()=>{const[r,e]=p.useState([h]),[l,n]=p.useState(""),i=v.filter(t=>!r.some(s=>s.id===t.id));return a.jsxs("div",{className:"flex w-full max-w-2xl flex-col gap-3",children:[a.jsx(u,{chips:r,onRemoveChip:t=>e(s=>s.filter(d=>d.id!==t)),value:l,onChange:n,onClear:()=>n(""),globalFocusKey:!1}),i.length>0&&a.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[a.jsx("span",{className:"text-2xs text-fg-subtle",children:"Add filter:"}),i.map(t=>a.jsx("button",{type:"button",onClick:()=>e(s=>[...s,t]),className:"rounded-full border border-line px-2 py-0.5 text-2xs text-fg-muted hover:bg-surface",children:t.label},t.id))]}),a.jsx("p",{className:"max-w-prose text-2xs leading-relaxed text-fg-subtle",children:"One tab stop. From the text: Backspace or ArrowLeft at the very start moves onto the last chip, Shift+Tab steps back into the chips. On a chip: Backspace or Delete removes it, Left/Right walk the chips, ArrowRight past the last one returns to the text. After a removal focus lands on the chip that took its place, else the previous one, else the text."})]})},h={id:"in:spam",label:"in:spam",tone:"scope"},v=[{id:"from:acme",label:"from:acme"},{id:"has:attachment",label:"has:attachment"},{id:"is:unread",label:"is:unread"},{id:"before:2026-01-01",label:"before:2026-01-01"}],c={render:()=>a.jsx(b,{}),play:async({canvasElement:r})=>{const e=x(r),l=e.getByRole("textbox",{name:"Search mail"}),n=()=>e.queryByRole("button",{name:"Clear search"});await o(n()).not.toBeInTheDocument(),await m.type(l,"invoice"),await o(n()).toBeVisible(),await m.click(e.getByRole("button",{name:"Clear search"})),await o(l).toHaveValue(""),await o(n()).not.toBeInTheDocument(),await o(e.getByRole("gridcell",{name:h.label})).toBeVisible()}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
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
}`,...c.parameters?.docs?.source}}};const T=["ClearTypedQuery"];export{c as ClearTypedQuery,T as __namedExportsOrder,O as default};
