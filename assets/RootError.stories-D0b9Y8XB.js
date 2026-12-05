import{A as i}from"./api-f91tCyDc.js";import{b as n,R as c,r as p}from"./RootError-DGStPjMM.js";import"./app-info-OFg2FO6R.js";import"./pwa-update-D9VZHS8J.js";import"./iframe-BA_n3tO2.js";import"./preload-helper-PPVm8Dsz.js";import"./ErrorState-DSKvKD0W.js";import"./circle-alert-DdEXuE_m.js";import"./createLucideIcon-AWDdwIHk.js";import"./error-classifier-7w12ua3W.js";import"./fatal-error-CvkLTItq.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./bug-report-DOcZ9nUF.js";import"./FatalErrorOverlay-_2aNuJh7.js";import"./overlay-scope-BoZcHhZA.js";import"./keymap-dispatch-DTaqnLKC.js";import"./octagon-alert-C3zv1g_Q.js";import"./use-modal-focus-B8KERy2n.js";import"./offline-choice-CTHxKxeL.js";import"./useTranslation-CiTkcXB_.js";const{expect:r,fn:m,within:s}=__STORYBOOK_MODULE_TEST__,V={title:"Playground/Shipped/App/RootError",component:c,parameters:{layout:"fullscreen"},args:{error:new i("Unauthorized",401),reset:m(),info:void 0},beforeEach:()=>n},t={play:async({canvasElement:a})=>{const e=s(a);await r(e.getByRole("button",{name:"Retry"})).toBeVisible(),await r(e.queryByRole("alertdialog")).toBeNull()}},o={beforeEach:()=>(p(),n),play:async({canvasElement:a})=>{const e=s(a.ownerDocument.body);await r(await e.findByRole("alertdialog")).toBeVisible(),await r(e.getByRole("button",{name:"Retry"})).toBeInTheDocument()}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Retry"
    })).toBeVisible();
    await expect(canvas.queryByRole("alertdialog")).toBeNull();
  }
}`,...t.parameters?.docs?.source},description:{story:"A 401 while the session check runs or renews: the retry stays on screen.",...t.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  beforeEach: () => {
    reportSignedOut();
    return resetSignedOut;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement.ownerDocument.body);
    await expect(await canvas.findByRole("alertdialog")).toBeVisible();
    await expect(canvas.getByRole("button", {
      name: "Retry"
    })).toBeInTheDocument();
  }
}`,...o.parameters?.docs?.source},description:{story:"The check refused and renewal failed: the notice opens over the retry.",...o.parameters?.docs?.description}}};const k=["SessionRefused","RenewalFailed"];export{o as RenewalFailed,t as SessionRefused,k as __namedExportsOrder,V as default};
