import{j as e}from"./iframe-CupnK-LR.js";import{M as y}from"./mcp-page-BPb2qkOM.js";import{M as x}from"./mcp-permission-list-bQIySZAv.js";import{B as p}from"./button-DpGhY1ZP.js";import{F as g,a as h}from"./field-CuFZhxnI.js";import{a as c}from"./mcp-fixtures-zRVi48z5.js";import"./preload-helper-PPVm8Dsz.js";import"./auth-card-Bia1zH8L.js";import"./cn-9uPUWyqs.js";import"./auth-hero-B4Iva1it.js";import"./card-Bj8V9Vm_.js";import"./check-DbeHJhw9.js";import"./createLucideIcon-DFQQEYhr.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./label-DSnGA6Fc.js";function m({clientName:t,permissions:a,oauthQuery:u,offerOperatorGrant:d}){return e.jsxs(y,{heading:`Allow ${t} to use your mail?`,intro:`${t} asks to:`,children:[e.jsx(x,{permissions:a}),e.jsxs("p",{className:"text-xs text-muted-foreground",children:["You can disconnect it at any time from"," ",e.jsx("a",{href:"/apps",className:"underline underline-offset-2",children:"connected apps"}),"."]}),e.jsxs("form",{method:"post",className:"flex flex-col gap-2",children:[e.jsx("input",{type:"hidden",name:"oauth_query",value:u}),d&&e.jsxs(g,{orientation:"horizontal",className:"min-h-11",children:[e.jsx("input",{id:"mcp-operator",type:"checkbox",name:"operator",value:"true",className:"size-4 accent-primary"}),e.jsx(h,{htmlFor:"mcp-operator",children:"Grant operator access"})]}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx(p,{type:"submit",name:"accept",value:"false",variant:"secondary",className:"flex-1",children:"Deny"}),e.jsx(p,{type:"submit",name:"accept",value:"true",className:"flex-1",children:"Allow"})]})]})]})}m.__docgenInfo={description:"",methods:[],displayName:"McpConsentPage",props:{clientName:{required:!0,tsType:{name:"string"},description:""},permissions:{required:!0,tsType:{name:"unknown"},description:""},oauthQuery:{required:!0,tsType:{name:"string"},description:""},offerOperatorGrant:{required:!0,tsType:{name:"boolean"},description:""}}};const{expect:s,within:l}=__STORYBOOK_MODULE_TEST__,V={title:"Playground/Shipped/MCP/McpConsentPage",component:m,parameters:{layout:"fullscreen"},args:{clientName:"Claude",oauthQuery:"client_id=abc&sig=xyz",offerOperatorGrant:!1}},r={args:{permissions:c},play:async({canvasElement:t})=>{const a=l(t);await s(a.getByText("Read your mail")).toBeVisible(),await s(a.getByText("Create and change folders and filters")).toBeVisible(),await s(a.getByRole("button",{name:"Allow"})).toBeVisible(),await s(a.getByRole("button",{name:"Deny"})).toBeVisible(),await s(a.queryByRole("checkbox",{name:"Grant operator access"})).not.toBeInTheDocument()}},n={args:{permissions:c,offerOperatorGrant:!0},play:async({canvasElement:t})=>{const a=l(t);await s(a.getByRole("checkbox",{name:"Grant operator access"})).not.toBeChecked()}},o={args:{permissions:c.slice(0,1)}},i={args:{clientName:"A very long assistant name registered by a desktop client",permissions:c}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    permissions: mcpPermissionsFixture
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Read your mail")).toBeVisible();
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
}`,...r.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    permissions: mcpPermissionsFixture.slice(0, 1)
  }
}`,...o.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    clientName: "A very long assistant name registered by a desktop client",
    permissions: mcpPermissionsFixture
  }
}`,...i.parameters?.docs?.source}}};const q=["WithoutOperatorGrant","WithOperatorGrant","ReadOnly","LongClientName"];export{i as LongClientName,o as ReadOnly,n as WithOperatorGrant,r as WithoutOperatorGrant,q as __namedExportsOrder,V as default};
