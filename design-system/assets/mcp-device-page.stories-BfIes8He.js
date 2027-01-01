import{j as e}from"./iframe-wrmODriB.js";import{M as y}from"./mcp-error-notice-B5_Ged0T.js";import{M as l,c as v}from"./mcp-page-N8Lmqqt2.js";import{M as x}from"./mcp-permission-list-CLY46CrR.js";import{B as d,b as h}from"./button-C3pL_-zL.js";import{a as f,F as k}from"./field-DB9wt-GR.js";import{I as C}from"./input-Dl-F1azk.js";import{m as w,a as B}from"./mcp-fixtures-pbu5RuCJ.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-CNfo3E6S.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./auth-card-CVNz3YiZ.js";import"./auth-hero-CngF5gvc.js";import"./card-esI8OTu7.js";import"./check-C2zXITCu.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useValueChanged-BhDj7db-.js";function b({userCode:n,error:r}){return e.jsxs(l,{heading:"Connect a device",intro:"Enter the code your terminal shows.",children:[r&&e.jsx(y,{error:r}),e.jsxs("form",{method:"get",className:"flex flex-col gap-4",children:[e.jsxs(f,{children:[e.jsx(k,{htmlFor:"mcp-user-code",children:"Code"}),e.jsx(C,{id:"mcp-user-code",name:"user_code",defaultValue:n,autoComplete:"one-time-code",autoCapitalize:"characters",spellCheck:!1,placeholder:"ABCD-EFGH",className:"font-mono uppercase tracking-widest",required:!0})]}),e.jsx(d,{type:"submit",children:"Continue"})]})]})}function j({userCode:n,clientName:r,permissions:u=[]}){return e.jsxs(l,{heading:"Approve this device?",intro:"Only approve if your terminal shows the same code.",children:[e.jsx("p",{className:"rounded-md border border-border bg-muted py-3 text-center font-mono text-2xl tracking-widest text-foreground",children:n}),r&&e.jsxs("p",{className:"text-dense wrap-anywhere text-foreground",children:[e.jsx("bdi",{className:"font-medium",children:r})," asks to use your mail."]}),u.length>0&&e.jsxs("div",{className:"flex flex-col gap-2",children:[e.jsx("p",{className:"text-dense text-muted-foreground",children:"It may:"}),e.jsx(x,{permissions:u})]}),e.jsx("p",{className:"text-dense text-muted-foreground",children:"Approving lets the device use your mail until you disconnect it."}),e.jsxs("form",{method:"post",className:"flex gap-2",children:[e.jsx("input",{type:"hidden",name:"user_code",value:n}),e.jsx(d,{type:"submit",name:"action",value:"deny",variant:"secondary",className:"flex-1",children:"Deny"}),e.jsx(d,{type:"submit",name:"action",value:"approve",className:"flex-1",children:"Approve"})]})]})}function E({approved:n,appUrl:r}){return e.jsx(l,{heading:n?"Device connected":"Device denied",intro:n?"Go back to your terminal; it signs in by itself.":"The device gets no access. You can close this page.",children:e.jsx("a",{href:v(r),className:h({variant:"secondary"}),children:"Manage connected apps"})})}function g({state:n,appUrl:r}){return n.kind==="enter"?e.jsx(b,{userCode:n.userCode,error:n.error}):n.kind==="confirm"?e.jsx(j,{...n}):e.jsx(E,{approved:n.kind==="approved",appUrl:r})}g.__docgenInfo={description:"",methods:[],displayName:"McpDevicePage",props:{state:{required:!0,tsType:{name:"union",raw:`| { kind: "enter"; userCode: string; error?: McpPageError }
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
}`,signature:{properties:[{key:"kind",value:{name:"literal",value:'"confirm"',required:!0}},{key:"userCode",value:{name:"string",required:!0}},{key:"clientName",value:{name:"string",required:!1},description:'The name the device registered with, such as "remit on my-laptop".'},{key:"permissions",value:{name:"unknown",required:!1}}]}},{name:"signature",type:"object",raw:'{ kind: "approved" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"approved"',required:!0}}]}},{name:"signature",type:"object",raw:'{ kind: "denied" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"denied"',required:!0}}]}}]},description:""},appUrl:{required:!0,tsType:{name:"string"},description:'The address of the app, such as "https://mail.example.com".'}}};const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,te={title:"Design System/MCP/McpDevicePage",component:g,parameters:{layout:"fullscreen"},args:{appUrl:"https://mail.example.com"}},a={args:{state:{kind:"enter",userCode:""}}},s={args:{state:{kind:"enter",userCode:"WXYZ-1234",error:{message:"That code is not valid or has expired.",fix:"Run remit mcp login again and enter the new code.",reportUrl:B.reportUrl}}},play:async({canvasElement:n})=>{const r=m(n);await t(r.getByRole("alert")).toHaveTextContent("Run remit mcp login again"),await t(r.getByLabelText("Code")).toHaveValue("WXYZ-1234")}},i={args:{state:{kind:"confirm",userCode:"ABCD-EFGH"}},play:async({canvasElement:n})=>{const r=m(n);await t(r.getByText("ABCD-EFGH")).toBeVisible(),await t(r.getByRole("button",{name:"Approve"})).toBeVisible(),await t(r.getByRole("button",{name:"Deny"})).toBeVisible()}},o={args:{state:{kind:"confirm",userCode:"ABCD-EFGH",clientName:"remit on studio-laptop",permissions:w}},play:async({canvasElement:n})=>{const r=m(n);await t(r.getByText("remit on studio-laptop")).toBeVisible(),await t(r.getByText("Read your mail")).toBeVisible()}},c={args:{state:{kind:"approved"}},play:async({canvasElement:n})=>{await t(m(n).getByRole("link",{name:"Manage connected apps"})).toHaveAttribute("href","https://mail.example.com/settings/connected-apps")}},p={args:{state:{kind:"denied"}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "enter",
      userCode: ""
    }
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...s.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "approved"
    }
  },
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByRole("link", {
      name: "Manage connected apps"
    })).toHaveAttribute("href", "https://mail.example.com/settings/connected-apps");
  }
}`,...c.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    state: {
      kind: "denied"
    }
  }
}`,...p.parameters?.docs?.source}}};const ae=["EnterCode","UnknownCode","Confirm","ConfirmNamedDevice","Approved","Denied"];export{c as Approved,i as Confirm,o as ConfirmNamedDevice,p as Denied,a as EnterCode,s as UnknownCode,ae as __namedExportsOrder,te as default};
