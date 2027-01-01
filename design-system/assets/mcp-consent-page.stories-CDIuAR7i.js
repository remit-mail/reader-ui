import{j as e}from"./iframe-wrmODriB.js";import{M as x,c as g}from"./mcp-page-N8Lmqqt2.js";import{M as h}from"./mcp-permission-list-CLY46CrR.js";import{B as p}from"./button-C3pL_-zL.js";import{a as f,F as B}from"./field-DB9wt-GR.js";import{m as c}from"./mcp-fixtures-pbu5RuCJ.js";import"./preload-helper-PPVm8Dsz.js";import"./auth-card-CVNz3YiZ.js";import"./cn-9uPUWyqs.js";import"./auth-hero-CngF5gvc.js";import"./card-esI8OTu7.js";import"./check-C2zXITCu.js";import"./createLucideIcon-r-G-k1tZ.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";function m({clientName:s,permissions:a,oauthQuery:d,offerOperatorGrant:u,appUrl:y}){return e.jsxs(x,{heading:`Allow ${s} to use your mail?`,intro:`${s} asks to:`,children:[e.jsx(h,{permissions:a}),e.jsxs("p",{className:"text-xs text-muted-foreground",children:["You can disconnect it at any time from"," ",e.jsx("a",{href:g(y),className:"underline underline-offset-2",children:"connected apps"}),"."]}),e.jsxs("form",{method:"post",className:"flex flex-col gap-2",children:[e.jsx("input",{type:"hidden",name:"oauth_query",value:d}),u&&e.jsxs(f,{orientation:"horizontal",className:"min-h-11",children:[e.jsx("input",{id:"mcp-operator",type:"checkbox",name:"operator",value:"true",className:"size-4 accent-primary"}),e.jsx(B,{htmlFor:"mcp-operator",children:"Grant operator access"})]}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx(p,{type:"submit",name:"accept",value:"false",variant:"secondary",className:"flex-1",children:"Deny"}),e.jsx(p,{type:"submit",name:"accept",value:"true",className:"flex-1",children:"Allow"})]})]})]})}m.__docgenInfo={description:"",methods:[],displayName:"McpConsentPage",props:{clientName:{required:!0,tsType:{name:"string"},description:""},permissions:{required:!0,tsType:{name:"unknown"},description:""},oauthQuery:{required:!0,tsType:{name:"string"},description:""},offerOperatorGrant:{required:!0,tsType:{name:"boolean"},description:""},appUrl:{required:!0,tsType:{name:"string"},description:'The address of the app, such as "https://mail.example.com".'}}};const{expect:t,within:l}=__STORYBOOK_MODULE_TEST__,E={title:"Design System/MCP/McpConsentPage",component:m,parameters:{layout:"fullscreen"},args:{clientName:"Claude",oauthQuery:"client_id=abc&sig=xyz",offerOperatorGrant:!1,appUrl:"https://mail.example.com"}},n={args:{permissions:c},play:async({canvasElement:s})=>{const a=l(s);await t(a.getByText("Read your mail")).toBeVisible(),await t(a.getByRole("link",{name:"connected apps"})).toHaveAttribute("href","https://mail.example.com/settings/connected-apps"),await t(a.getByText("Create and change folders and filters")).toBeVisible(),await t(a.getByRole("button",{name:"Allow"})).toBeVisible(),await t(a.getByRole("button",{name:"Deny"})).toBeVisible(),await t(a.queryByRole("checkbox",{name:"Grant operator access"})).not.toBeInTheDocument()}},r={args:{permissions:c,offerOperatorGrant:!0},play:async({canvasElement:s})=>{const a=l(s);await t(a.getByRole("checkbox",{name:"Grant operator access"})).not.toBeChecked()}},o={args:{permissions:c.slice(0,1)}},i={args:{clientName:"A very long assistant name registered by a desktop client",permissions:c}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    permissions: mcpPermissionsFixture
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Read your mail")).toBeVisible();
    await expect(canvas.getByRole("link", {
      name: "connected apps"
    })).toHaveAttribute("href", "https://mail.example.com/settings/connected-apps");
    await expect(canvas.getByText("Create and change folders and filters")).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Allow"
    })).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Deny"
    })).toBeVisible();
    await expect(canvas.queryByRole("checkbox", {
      name: "Grant operator access"
    })).not.toBeInTheDocument();
  }
}`,...n.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    permissions: mcpPermissionsFixture,
    offerOperatorGrant: true
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("checkbox", {
      name: "Grant operator access"
    })).not.toBeChecked();
  }
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    permissions: mcpPermissionsFixture.slice(0, 1)
  }
}`,...o.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    clientName: "A very long assistant name registered by a desktop client",
    permissions: mcpPermissionsFixture
  }
}`,...i.parameters?.docs?.source}}};const V=["WithoutOperatorGrant","WithOperatorGrant","ReadOnly","LongClientName"];export{i as LongClientName,o as ReadOnly,r as WithOperatorGrant,n as WithoutOperatorGrant,V as __namedExportsOrder,E as default};
