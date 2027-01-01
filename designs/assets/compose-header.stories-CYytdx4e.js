import{j as e,r as n}from"./iframe-AD56Mv96.js";import{C as r}from"./compose-address-field-DtW7B6Cw.js";import{C as b,a as O,c as F}from"./compose-subject-field-kXSGBSrW.js";import"./preload-helper-PPVm8Dsz.js";import"./x-CbrOED-o.js";import"./createLucideIcon-B59oU-0Y.js";import"./cn-9uPUWyqs.js";import"./button-CQZoAGh1.js";import"./suggest-combobox-B9JnjCgO.js";import"./combobox-CrkyKyGc.js";import"./input-group-D81Jc0ev.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./check-DNgOmhZJ.js";import"./chevron-down-TJalW0cz.js";import"./FloatingRootStore-DovCMPBO.js";import"./visuallyHidden-BI2aS7uD.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./ItemIndicator-CAYfonMY.js";import"./getHighlightReason-qDOFoZg3.js";import"./stringifyLocale-BMPUsiav.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useScrollLock-CWDnd4AD.js";import"./scrollable-BdVRJQ9z.js";import"./usePositioner-CPTzMfe3.js";import"./label-DCMQuIp2.js";const{expect:o,userEvent:l,within:B}=__STORYBOOK_MODULE_TEST__,N=({email:t})=>e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx("label",{className:"text-dense text-muted-foreground shrink-0 w-12 pt-1.5",children:"From:"}),e.jsx("div",{className:"text-dense py-1.5",children:t})]}),me={title:"Mail/Compose/Parts",component:b,parameters:{layout:"padded",docs:{description:{component:`Who the message is going to and what it is about. Cc and Bcc are not there
until they are asked for — the common message has one recipient line, and
three empty ones push the writing surface off a phone.`}}}},m=({initialTo:t=[],initialCc:a,initialBcc:p,initialSubject:w="",collapsed:y=!1,summaryFrom:g})=>{const[d,v]=n.useState(t),[u,C]=n.useState(a??[]),[h,j]=n.useState(p??[]),[T,S]=n.useState(a!==void 0),[R,f]=n.useState(p!==void 0),[x,E]=n.useState(w),[k,L]=n.useState(y);return e.jsx("div",{className:"w-[560px] border border-border bg-card",children:e.jsx(b,{collapsed:k,onExpand:()=>L(!1),summary:F({to:d,cc:u,bcc:h,subject:x}),summaryFrom:g,from:e.jsx(N,{email:"alice@northwind.example"}),to:e.jsx(r,{label:"To",addresses:d,onChange:v,placeholder:"Recipients"}),cc:T?e.jsx(r,{label:"Cc",addresses:u,onChange:C}):void 0,bcc:R?e.jsx(r,{label:"Bcc",addresses:h,onChange:j}):void 0,subject:e.jsx(O,{value:x,onChange:E}),onShowCc:()=>S(!0),onShowBcc:()=>f(!0)})})},c={render:()=>e.jsx(m,{initialTo:[{email:"ada@northwind.example",displayName:"Ada"}],initialCc:[{email:"grace@northwind.example"}],initialBcc:[],initialSubject:"Re: Q3 planning"})},s={tags:["!dev"],render:()=>e.jsx(m,{collapsed:!0,initialTo:[{email:"ada@northwind.example",displayName:"Ada Fennimore"}],initialSubject:"Re: Q3 planning",summaryFrom:"alice@northwind.example"}),play:async({canvasElement:t})=>{const a=B(t);await l.click(a.getByRole("button",{name:/Show recipients and subject/})),await o(a.getByLabelText("To:")).toBeVisible()}},i={tags:["!dev"],render:()=>e.jsx(m,{}),play:async({canvasElement:t})=>{const a=B(t);await o(a.queryByLabelText("Cc:")).not.toBeInTheDocument(),await l.click(a.getByRole("button",{name:"Cc"})),await o(a.getByLabelText("Cc:")).toBeVisible(),await o(a.queryByLabelText("Bcc:")).not.toBeInTheDocument(),await l.click(a.getByRole("button",{name:"Bcc"})),await o(a.getByLabelText("Bcc:")).toBeVisible()}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <Harness initialTo={[{
    email: "ada@northwind.example",
    displayName: "Ada"
  }]} initialCc={[{
    email: "grace@northwind.example"
  }]} initialBcc={[]} initialSubject="Re: Q3 planning" />
}`,...c.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness collapsed initialTo={[{
    email: "ada@northwind.example",
    displayName: "Ada Fennimore"
  }]} initialSubject="Re: Q3 planning" summaryFrom="alice@northwind.example" />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: /Show recipients and subject/
    }));
    await expect(canvas.getByLabelText("To:")).toBeVisible();
  }
}`,...s.parameters?.docs?.source},description:{story:`The collapsed line is the way back. Pressing it puts the recipient rows
back — with the keyboard up it is the only route to Cc, Bcc and the subject,
and a bar that looks pressable and is not reads as a broken app.`,...s.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};const pe=["CcAndBccRevealed","CollapsedExpandsOnPress","RevealingCcLeavesBccOnOffer"];export{c as CcAndBccRevealed,s as CollapsedExpandsOnPress,i as RevealingCcLeavesBccOnOffer,pe as __namedExportsOrder,me as default};
