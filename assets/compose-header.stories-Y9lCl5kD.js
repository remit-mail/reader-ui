import{j as e,r as n}from"./iframe-DcQUd8TX.js";import{C as r}from"./compose-address-field-BSxr7uUx.js";import{C as x,a as k,c as O}from"./compose-subject-field-DslL7DQD.js";import"./preload-helper-PPVm8Dsz.js";import"./suggest-list-C4WjqWbQ.js";import"./cn-IyxL_b2c.js";import"./x-BQ0EIaQU.js";import"./createLucideIcon-cebxmw7o.js";import"./chevron-down-f5ORy7GY.js";const{expect:c,userEvent:l,within:B}=__STORYBOOK_MODULE_TEST__,N=({email:t})=>e.jsxs("div",{className:"flex items-start gap-2",children:[e.jsx("label",{className:"text-sm text-fg-muted shrink-0 w-12 pt-1.5",children:"From:"}),e.jsx("div",{className:"text-sm py-1.5",children:t})]}),Q={title:"Mail/Compose/Parts",component:x,parameters:{layout:"padded",docs:{description:{component:`Who the message is going to and what it is about. Cc and Bcc are not there
until they are asked for — the common message has one recipient line, and
three empty ones push the writing surface off a phone.`}}}},d=({initialTo:t=[],initialCc:a,initialBcc:p,initialSubject:w="",collapsed:y=!1})=>{const[m,g]=n.useState(t),[u,v]=n.useState(a??[]),[h,C]=n.useState(p??[]),[j,T]=n.useState(a!==void 0),[S,f]=n.useState(p!==void 0),[b,R]=n.useState(w),[E,L]=n.useState(y);return e.jsx("div",{className:"w-[560px] border border-line bg-surface",children:e.jsx(x,{collapsed:E,onExpand:()=>L(!1),summary:O({to:m,cc:u,bcc:h,subject:b}),from:e.jsx(N,{email:"alice@northwind.example"}),to:e.jsx(r,{label:"To",addresses:m,onChange:g,placeholder:"Recipients"}),cc:j?e.jsx(r,{label:"Cc",addresses:u,onChange:v}):void 0,bcc:S?e.jsx(r,{label:"Bcc",addresses:h,onChange:C}):void 0,subject:e.jsx(k,{value:b,onChange:R}),onShowCc:()=>T(!0),onShowBcc:()=>f(!0)})})},o={render:()=>e.jsx(d,{initialTo:[{email:"ada@northwind.example",displayName:"Ada"}],initialCc:[{email:"grace@northwind.example"}],initialBcc:[],initialSubject:"Re: Q3 planning"})},s={tags:["!dev"],render:()=>e.jsx(d,{collapsed:!0,initialTo:[{email:"ada@northwind.example",displayName:"Ada Lovelace"}],initialSubject:"Re: Q3 planning"}),play:async({canvasElement:t})=>{const a=B(t);await l.click(a.getByRole("button",{name:"Show recipients and subject"})),await c(a.getByLabelText("To:")).toBeVisible()}},i={tags:["!dev"],render:()=>e.jsx(d,{}),play:async({canvasElement:t})=>{const a=B(t);await c(a.queryByLabelText("Cc:")).not.toBeInTheDocument(),await l.click(a.getByRole("button",{name:"Cc"})),await c(a.getByLabelText("Cc:")).toBeVisible(),await c(a.queryByLabelText("Bcc:")).not.toBeInTheDocument(),await l.click(a.getByRole("button",{name:"Bcc"})),await c(a.getByLabelText("Bcc:")).toBeVisible()}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <Harness initialTo={[{
    email: "ada@northwind.example",
    displayName: "Ada"
  }]} initialCc={[{
    email: "grace@northwind.example"
  }]} initialBcc={[]} initialSubject="Re: Q3 planning" />
}`,...o.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness collapsed initialTo={[{
    email: "ada@northwind.example",
    displayName: "Ada Lovelace"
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
}`,...i.parameters?.docs?.source}}};const M=["CcAndBccRevealed","CollapsedExpandsOnPress","RevealingCcLeavesBccOnOffer"];export{o as CcAndBccRevealed,s as CollapsedExpandsOnPress,i as RevealingCcLeavesBccOnOffer,M as __namedExportsOrder,Q as default};
