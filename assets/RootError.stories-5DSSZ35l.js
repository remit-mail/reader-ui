import{A as i}from"./api-DcCm-flr.js";import{R as a}from"./RootError-CJTdikZA.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./button-link-D9aA2oKO.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./alert-CUDljE4a.js";import"./FatalErrorOverlay-dopAK7LZ.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./octagon-alert-C2oE7ED4.js";import"./bug-report-MAd13cWU.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./fatal-error-Bg_crASQ.js";const{expect:e,fn:n,within:s}=__STORYBOOK_MODULE_TEST__,N={title:"Playground/Shipped/App/RootError",component:a,parameters:{layout:"fullscreen"},args:{error:new i("Unauthorized",401),reset:n(),info:void 0}},o={play:async({canvasElement:r})=>{const t=s(r);await e(t.getByRole("button",{name:"Retry"})).toBeVisible(),await e(t.getByRole("link",{name:"Go to inbox"})).toBeVisible(),await e(t.queryByRole("alertdialog")).toBeNull()}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Retry"
    })).toBeVisible();
    await expect(canvas.getByRole("link", {
      name: "Go to inbox"
    })).toBeVisible();
    await expect(canvas.queryByRole("alertdialog")).toBeNull();
  }
}`,...o.parameters?.docs?.source},description:{story:"A 401 while the session check runs or renews: the ways out stay on screen.",...o.parameters?.docs?.description}}};const U=["SessionRefused"];export{o as SessionRefused,U as __namedExportsOrder,N as default};
