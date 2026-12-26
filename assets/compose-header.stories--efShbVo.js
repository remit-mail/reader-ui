import{j as e,r as n}from"./iframe-CupnK-LR.js";import{C as c}from"./compose-address-field-rqJ6vObj.js";import{C as x,a as L,c as O}from"./compose-subject-field-BnrCIuP6.js";import"./preload-helper-PPVm8Dsz.js";import"./x-B7EjNfBT.js";import"./createLucideIcon-DFQQEYhr.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./suggest-combobox-BsxWuywc.js";import"./combobox-DLSHeyDg.js";import"./input-group-BMNfQXvW.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./check-DbeHJhw9.js";import"./chevron-down-O21KVgeM.js";import"./useControlled-B6t5pF-q.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollable-CA3ZeeTv.js";import"./DirectionContext-ABOZY7Yp.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./label-DSnGA6Fc.js";const{expect:o,userEvent:l,within:B}=__STORYBOOK_MODULE_TEST__,N=({email:a})=>e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx("label",{className:"text-dense text-muted-foreground shrink-0 w-12 pt-1.5",children:"From:"}),e.jsx("div",{className:"text-dense py-1.5",children:a})]}),Ce={title:"Mail/Compose/Parts",component:x,parameters:{layout:"padded",docs:{description:{component:`Who the message is going to and what it is about. Cc and Bcc are not there
until they are asked for — the common message has one recipient line, and
three empty ones push the writing surface off a phone.`}}}},p=({initialTo:a=[],initialCc:t,initialBcc:m,initialSubject:w="",collapsed:y=!1})=>{const[d,g]=n.useState(a),[u,v]=n.useState(t??[]),[h,C]=n.useState(m??[]),[j,T]=n.useState(t!==void 0),[S,R]=n.useState(m!==void 0),[b,f]=n.useState(w),[E,k]=n.useState(y);return e.jsx("div",{className:"w-[560px] border border-border bg-card",children:e.jsx(x,{collapsed:E,onExpand:()=>k(!1),summary:O({to:d,cc:u,bcc:h,subject:b}),from:e.jsx(N,{email:"alice@northwind.example"}),to:e.jsx(c,{label:"To",addresses:d,onChange:g,placeholder:"Recipients"}),cc:j?e.jsx(c,{label:"Cc",addresses:u,onChange:v}):void 0,bcc:S?e.jsx(c,{label:"Bcc",addresses:h,onChange:C}):void 0,subject:e.jsx(L,{value:b,onChange:f}),onShowCc:()=>T(!0),onShowBcc:()=>R(!0)})})},i={render:()=>e.jsx(p,{initialTo:[{email:"ada@northwind.example",displayName:"Ada"}],initialCc:[{email:"grace@northwind.example"}],initialBcc:[],initialSubject:"Re: Q3 planning"})},s={tags:["!dev"],render:()=>e.jsx(p,{collapsed:!0,initialTo:[{email:"ada@northwind.example",displayName:"Ada Fennimore"}],initialSubject:"Re: Q3 planning"}),play:async({canvasElement:a})=>{const t=B(a);await l.click(t.getByRole("button",{name:"Show recipients and subject"})),await o(t.getByLabelText("To:")).toBeVisible()}},r={tags:["!dev"],render:()=>e.jsx(p,{}),play:async({canvasElement:a})=>{const t=B(a);await o(t.queryByLabelText("Cc:")).not.toBeInTheDocument(),await l.click(t.getByRole("button",{name:"Cc"})),await o(t.getByLabelText("Cc:")).toBeVisible(),await o(t.queryByLabelText("Bcc:")).not.toBeInTheDocument(),await l.click(t.getByRole("button",{name:"Bcc"})),await o(t.getByLabelText("Bcc:")).toBeVisible()}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <Harness initialTo={[{
    email: "ada@northwind.example",
    displayName: "Ada"
  }]} initialCc={[{
    email: "grace@northwind.example"
  }]} initialBcc={[]} initialSubject="Re: Q3 planning" />
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness collapsed initialTo={[{
    email: "ada@northwind.example",
    displayName: "Ada Fennimore"
  }]} initialSubject="Re: Q3 planning" />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Show recipients and subject"
    }));
    await expect(canvas.getByLabelText("To:")).toBeVisible();
  }
}`,...s.parameters?.docs?.source},description:{story:`The collapsed line is the way back. Pressing it puts the recipient rows
back — with the keyboard up it is the only route to Cc, Bcc and the subject,
and a bar that looks pressable and is not reads as a broken app.`,...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByLabelText("Cc:")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", {
      name: "Cc"
    }));
    await expect(canvas.getByLabelText("Cc:")).toBeVisible();
    await expect(canvas.queryByLabelText("Bcc:")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", {
      name: "Bcc"
    }));
    await expect(canvas.getByLabelText("Bcc:")).toBeVisible();
  }
}`,...r.parameters?.docs?.source}}};const je=["CcAndBccRevealed","CollapsedExpandsOnPress","RevealingCcLeavesBccOnOffer"];export{i as CcAndBccRevealed,s as CollapsedExpandsOnPress,r as RevealingCcLeavesBccOnOffer,je as __namedExportsOrder,Ce as default};
