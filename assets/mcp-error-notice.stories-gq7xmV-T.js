import{j as a}from"./iframe-CupnK-LR.js";import{M as n}from"./mcp-error-notice-BUCoftcM.js";import{m as e}from"./mcp-fixtures-zRVi48z5.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";const{expect:i,within:s}=__STORYBOOK_MODULE_TEST__,F={title:"Playground/Shipped/MCP/McpErrorNotice",component:n,parameters:{layout:"padded"},decorators:[t=>a.jsx("div",{className:"mx-auto max-w-sm",children:a.jsx(t,{})})]},r={args:{error:e},play:async({canvasElement:t})=>{const o=s(t);await i(o.getByRole("alert")).toHaveTextContent(e.fix),await i(o.getByRole("link",{name:"Report an issue"})).toHaveAttribute("href",e.reportUrl)}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};const S=["StatesTheFix"];export{r as StatesTheFix,S as __namedExportsOrder,F as default};
