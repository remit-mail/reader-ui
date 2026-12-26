import{j as e}from"./iframe-CupnK-LR.js";import{C as u}from"./circle-check-rvWjilUb.js";import{c as g}from"./createLucideIcon-DFQQEYhr.js";import{M as x}from"./mcp-error-notice-BUCoftcM.js";import{M as f}from"./mcp-page-BPb2qkOM.js";import{M as h}from"./mcp-permission-list-bQIySZAv.js";import{A as y,b as j}from"./alert-CUDljE4a.js";import{B as C}from"./button-DpGhY1ZP.js";import{m as D,a as d}from"./mcp-fixtures-zRVi48z5.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./auth-card-Bia1zH8L.js";import"./auth-hero-B4Iva1it.js";import"./card-Bj8V9Vm_.js";import"./check-DbeHJhw9.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const m={name:"unplug",size:24,node:[["path",{d:"m19 5 3-3",key:"yk6iyv"}],["path",{d:"m2 22 3-3",key:"19mgm9"}],["path",{d:"M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z",key:"goz73y"}],["path",{d:"M7.5 13.5 10 11",key:"7xgeeb"}],["path",{d:"M10.5 16.5 13 14",key:"10btkg"}],["path",{d:"m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z",key:"1snsnr"}]]};m.node;const M=g(m);function b({app:s}){return e.jsxs("li",{className:"flex flex-col gap-3 py-4 first:pt-0 last:pb-0",children:[e.jsxs("div",{className:"flex items-start justify-between gap-3",children:[e.jsxs("div",{className:"min-w-0",children:[e.jsx("p",{className:"truncate font-medium text-foreground",children:s.name}),e.jsxs("p",{className:"text-xs text-muted-foreground",children:["Connected on ",s.connectedOn]})]}),e.jsxs("form",{method:"post",children:[e.jsx("input",{type:"hidden",name:"client_id",value:s.clientId}),e.jsxs(C,{type:"submit",variant:"destructive",size:"sm","aria-label":`Disconnect ${s.name}`,children:[e.jsx(M,{"aria-hidden":"true"}),"Disconnect"]})]})]}),e.jsx(h,{permissions:s.permissions})]})}function l({apps:s,disconnected:n,error:c}){return e.jsxs(f,{heading:"Connected apps",intro:"These apps can use your mail. Disconnecting one signs it out at once.",children:[c&&e.jsx(x,{error:c}),n&&e.jsxs(y,{role:"status",className:"*:[svg]:text-success",children:[e.jsx(u,{"aria-hidden":"true"}),e.jsxs(j,{children:["Disconnected ",n,". It can no longer use your mail."]})]}),s.length===0?e.jsx("p",{className:"text-dense text-muted-foreground",children:"No apps are connected. Add remit as a connector in Claude to connect one."}):e.jsx("ul",{className:"flex flex-col divide-y divide-border",children:s.map(p=>e.jsx(b,{app:p},p.clientId))})]})}l.__docgenInfo={description:"",methods:[],displayName:"McpConnectedAppsPage",props:{apps:{required:!0,tsType:{name:"unknown"},description:""},disconnected:{required:!1,tsType:{name:"string"},description:""},error:{required:!1,tsType:{name:"McpPageError"},description:""}}};const{expect:v,within:N}=__STORYBOOK_MODULE_TEST__,H={title:"Playground/Shipped/MCP/McpConnectedAppsPage",component:l,parameters:{layout:"fullscreen"}},i=[{clientId:"client-claude-ai",name:"Claude",permissions:d,connectedOn:"12 October 2026"},{clientId:"client-claude-code",name:"Claude Code",permissions:d.slice(0,1),connectedOn:"20 October 2026"}],r={args:{apps:i},play:async({canvasElement:s})=>{const n=N(s);await v(n.getByRole("button",{name:"Disconnect Claude Code"})).toBeVisible()}},t={args:{apps:i.slice(1),disconnected:"Claude"}},a={args:{apps:[]}},o={args:{apps:i,error:{message:"Disconnecting Claude failed.",fix:"Reload the page and try again.",reportUrl:D.reportUrl}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    apps
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Disconnect Claude Code"
    })).toBeVisible();
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    apps: apps.slice(1),
    disconnected: "Claude"
  }
}`,...t.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    apps: []
  }
}`,...a.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    apps,
    error: {
      message: "Disconnecting Claude failed.",
      fix: "Reload the page and try again.",
      reportUrl: mcpErrorFixture.reportUrl
    }
  }
}`,...o.parameters?.docs?.source}}};const Q=["TwoApps","JustDisconnected","NoApps","DisconnectFailed"];export{o as DisconnectFailed,t as JustDisconnected,a as NoApps,r as TwoApps,Q as __namedExportsOrder,H as default};
