import{j as e}from"./iframe-CupnK-LR.js";import{M as v}from"./mcp-error-notice-BUCoftcM.js";import{M as p}from"./mcp-page-BPb2qkOM.js";import{M as x}from"./mcp-permission-list-bQIySZAv.js";import{B as m,b as y}from"./button-DpGhY1ZP.js";import{F as h,a as f}from"./field-CuFZhxnI.js";import{I as k}from"./input-DrBwMY7X.js";import{a as C,m as w}from"./mcp-fixtures-zRVi48z5.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./index-BFE4cMjq.js";import"./auth-card-Bia1zH8L.js";import"./auth-hero-B4Iva1it.js";import"./card-Bj8V9Vm_.js";import"./check-DbeHJhw9.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./label-DSnGA6Fc.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";function B({userCode:r,error:n}){return e.jsxs(p,{heading:"Connect a device",intro:"Enter the code your terminal shows.",children:[n&&e.jsx(v,{error:n}),e.jsxs("form",{method:"get",className:"flex flex-col gap-4",children:[e.jsxs(h,{children:[e.jsx(f,{htmlFor:"mcp-user-code",children:"Code"}),e.jsx(k,{id:"mcp-user-code",name:"user_code",defaultValue:r,autoComplete:"one-time-code",autoCapitalize:"characters",spellCheck:!1,placeholder:"ABCD-EFGH",className:"font-mono uppercase tracking-widest",required:!0})]}),e.jsx(m,{type:"submit",children:"Continue"})]})]})}function b({userCode:r,clientName:n,permissions:u=[]}){return e.jsxs(p,{heading:"Approve this device?",intro:"Only approve if your terminal shows the same code.",children:[e.jsx("p",{className:"rounded-md border border-border bg-muted py-3 text-center font-mono text-2xl tracking-widest text-foreground",children:r}),n&&e.jsxs("p",{className:"text-dense wrap-anywhere text-foreground",children:[e.jsx("bdi",{className:"font-medium",children:n})," asks to use your mail."]}),u.length>0&&e.jsxs("div",{className:"flex flex-col gap-2",children:[e.jsx("p",{className:"text-dense text-muted-foreground",children:"It may:"}),e.jsx(x,{permissions:u})]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:"Approving lets the device use your mail until you disconnect it."}),e.jsxs("form",{method:"post",className:"flex gap-2",children:[e.jsx("input",{type:"hidden",name:"user_code",value:r}),e.jsx(m,{type:"submit",name:"action",value:"deny",variant:"secondary",className:"flex-1",children:"Deny"}),e.jsx(m,{type:"submit",name:"action",value:"approve",className:"flex-1",children:"Approve"})]})]})}function j({approved:r}){return e.jsx(p,{heading:r?"Device connected":"Device denied",intro:r?"Go back to your terminal; it signs in by itself.":"The device gets no access. You can close this page.",children:e.jsx("a",{href:"/apps",className:y({variant:"secondary"}),children:"Manage connected apps"})})}function g({state:r}){return r.kind==="enter"?e.jsx(B,{userCode:r.userCode,error:r.error}):r.kind==="confirm"?e.jsx(b,{...r}):e.jsx(j,{approved:r.kind==="approved"})}g.__docgenInfo={description:"",methods:[],displayName:"McpDevicePage",props:{state:{required:!0,tsType:{name:"union",raw:`| { kind: "enter"; userCode: string; error?: McpPageError }
| {
		kind: "confirm";
		userCode: string;
		/** The name the device registered with, such as "remit on my-laptop". */
		clientName?: string;
		permissions?: readonly McpPermission[];
  }
| { kind: "approved" }
| { kind: "denied" }`,elements:[{name:"signature",type:"object",raw:'{ kind: "enter"; userCode: string; error?: McpPageError }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"enter"',required:!0}},{key:"userCode",value:{name:"string",required:!0}},{key:"error",value:{name:"McpPageError",required:!1}}]}},{name:"signature",type:"object",raw:`{
kind: "confirm";
userCode: string;
/** The name the device registered with, such as "remit on my-laptop". */
clientName?: string;
permissions?: readonly McpPermission[];
}`,signature:{properties:[{key:"kind",value:{name:"literal",value:'"confirm"',required:!0}},{key:"userCode",value:{name:"string",required:!0}},{key:"clientName",value:{name:"string",required:!1},description:'The name the device registered with, such as "remit on my-laptop".'},{key:"permissions",value:{name:"unknown",required:!1}}]}},{name:"signature",type:"object",raw:'{ kind: "approved" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"approved"',required:!0}}]}},{name:"signature",type:"object",raw:'{ kind: "denied" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"denied"',required:!0}}]}}]},description:""}}};const{expect:t,within:l}=__STORYBOOK_MODULE_TEST__,ae={title:"Playground/Shipped/MCP/McpDevicePage",component:g,parameters:{layout:"fullscreen"}},a={args:{state:{kind:"enter",userCode:""}}},o={args:{state:{kind:"enter",userCode:"WXYZ-1234",error:{message:"That code is not valid or has expired.",fix:"Run remit mcp login again and enter the new code.",reportUrl:w.reportUrl}}},play:async({canvasElement:r})=>{const n=l(r);await t(n.getByRole("alert")).toHaveTextContent("Run remit mcp login again"),await t(n.getByLabelText("Code")).toHaveValue("WXYZ-1234")}},i={args:{state:{kind:"confirm",userCode:"ABCD-EFGH"}},play:async({canvasElement:r})=>{const n=l(r);await t(n.getByText("ABCD-EFGH")).toBeVisible(),await t(n.getByRole("button",{name:"Approve"})).toBeVisible(),await t(n.getByRole("button",{name:"Deny"})).toBeVisible()}},s={args:{state:{kind:"confirm",userCode:"ABCD-EFGH",clientName:"remit on studio-laptop",permissions:C}},play:async({canvasElement:r})=>{const n=l(r);await t(n.getByText("remit on studio-laptop")).toBeVisible(),await t(n.getByText("Read your mail")).toBeVisible()}},c={args:{state:{kind:"approved"}}},d={args:{state:{kind:"denied"}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "enter",
      userCode: ""
    }
  }
}`,...a.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "enter",
      userCode: "WXYZ-1234",
      error: {
        message: "That code is not valid or has expired.",
        fix: "Run remit mcp login again and enter the new code.",
        reportUrl: mcpErrorFixture.reportUrl
      }
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Run remit mcp login again");
    await expect(canvas.getByLabelText("Code")).toHaveValue("WXYZ-1234");
  }
}`,...o.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "confirm",
      userCode: "ABCD-EFGH"
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("ABCD-EFGH")).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Approve"
    })).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Deny"
    })).toBeVisible();
  }
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "confirm",
      userCode: "ABCD-EFGH",
      clientName: "remit on studio-laptop",
      permissions: mcpPermissionsFixture
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("remit on studio-laptop")).toBeVisible();
    await expect(canvas.getByText("Read your mail")).toBeVisible();
  }
}`,...s.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "approved"
    }
  }
}`,...c.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "denied"
    }
  }
}`,...d.parameters?.docs?.source}}};const oe=["EnterCode","UnknownCode","Confirm","ConfirmNamedDevice","Approved","Denied"];export{c as Approved,i as Confirm,s as ConfirmNamedDevice,d as Denied,a as EnterCode,o as UnknownCode,oe as __namedExportsOrder,ae as default};
