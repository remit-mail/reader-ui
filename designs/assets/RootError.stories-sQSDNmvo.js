import{A as a}from"./api-DcCm-flr.js";import{R as n}from"./RootError-CEcCLLPe.js";import"./iframe-AD56Mv96.js";import"./preload-helper-PPVm8Dsz.js";import"./button-link-DI_7Fy9u.js";import"./cn-9uPUWyqs.js";import"./button-CQZoAGh1.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./createLucideIcon-B59oU-0Y.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./alert-D-Qc31Jr.js";import"./FatalErrorOverlay-BYukUjGx.js";import"./overlay-scope-BRJUvppS.js";import"./layout-breakpoints-BWoFgwen.js";import"./octagon-alert-CcKu3kfA.js";import"./bug-report-Cpj-U-AF.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./fatal-error-DteYaBGY.js";const{expect:t,fn:i,within:s}=__STORYBOOK_MODULE_TEST__,k={title:"App/Errors/RootError",component:n,parameters:{layout:"fullscreen"},args:{error:new a("Unauthorized",401),reset:i(),info:void 0}},e={play:async({canvasElement:r})=>{const o=s(r);await t(o.getByRole("button",{name:"Retry"})).toBeVisible(),await t(o.getByRole("link",{name:"Go to inbox"})).toBeVisible(),await t(o.queryByRole("alertdialog")).toBeNull()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...e.parameters?.docs?.source},description:{story:"A 401 while the session check runs or renews: the ways out stay on screen.",...e.parameters?.docs?.description}}};const T=["SessionRefused"];export{e as SessionRefused,T as __namedExportsOrder,k as default};
