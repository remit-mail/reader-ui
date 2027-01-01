import{j as a}from"./iframe-wrmODriB.js";import{M as n}from"./mcp-error-notice-B5_Ged0T.js";import{a as e}from"./mcp-fixtures-pbu5RuCJ.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-CNfo3E6S.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";const{expect:i,within:s}=__STORYBOOK_MODULE_TEST__,F={title:"Design System/MCP/McpErrorNotice",component:n,parameters:{layout:"padded"},decorators:[r=>a.jsx("div",{className:"mx-auto max-w-sm",children:a.jsx(r,{})})]},t={args:{error:e},play:async({canvasElement:r})=>{const o=s(r);await i(o.getByRole("alert")).toHaveTextContent(e.fix),await i(o.getByRole("link",{name:"Report an issue"})).toHaveAttribute("href",e.reportUrl)}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    error: mcpErrorFixture
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent(mcpErrorFixture.fix);
    await expect(canvas.getByRole("link", {
      name: "Report an issue"
    })).toHaveAttribute("href", mcpErrorFixture.reportUrl);
  }
}`,...t.parameters?.docs?.source}}};const S=["StatesTheFix"];export{t as StatesTheFix,S as __namedExportsOrder,F as default};
