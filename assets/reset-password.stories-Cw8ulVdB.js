import{h as p}from"./index-DuLGg0el.js";import{R as l}from"./ResetPasswordPage-D-wtyH09.js";import{H as m}from"./iframe-CupnK-LR.js";import"./auth-card-Bia1zH8L.js";import"./cn-9uPUWyqs.js";import"./auth-footer-C8W6VuMk.js";import"./auth-hero-B4Iva1it.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./card-Bj8V9Vm_.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./password-input-DGasGAwo.js";import"./input-group-BMNfQXvW.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./eye-off-DBU-6i9R.js";import"./info-BZB0Kc5B.js";import"./bug-report-MAd13cWU.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./error-classifier-FzcFreXd.js";import"./api-DcCm-flr.js";import"./account-menu-mode-DCHJBbFW.js";import"./fatal-error-Bg_crASQ.js";import"./session-storage-DiCHMlOH.js";import"./preload-helper-PPVm8Dsz.js";const{expect:t,fn:d,userEvent:w,waitFor:u,within:i}=__STORYBOOK_MODULE_TEST__,g=p.post("/api/auth/reset-password",()=>m.json({status:!0})),ne={title:"Playground/Shipped/Sign in/Reset link",component:l,args:{token:"q8Zr2w1kVb0x",onDone:d()},parameters:{layout:"fullscreen",msw:{handlers:[g]}}},c=async(e,a)=>{const s=i(e);await w.type(await s.findByLabelText("New password"),a),await w.click(s.getByRole("button",{name:"Set password"}))},o={play:async({args:e,canvasElement:a})=>{const s=i(a);await t(await s.findByText("Choose a new password")).toBeVisible(),await t(s.getByLabelText("New password")).toHaveFocus(),await c(a,"a long phrase to remember"),await u(()=>t(e.onDone).toHaveBeenCalled())}},n={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INVALID_TOKEN",message:"Invalid token"},{status:400}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await t(await a.findByText("This link no longer works. Ask for a new one.")).toBeVisible()}},r={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INTERNAL_SERVER_ERROR",message:"Internal error"},{status:500}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await t(await a.findByText(/Your password was not set/)).toBeVisible(),await t(a.getByRole("link",{name:"Report an issue"})).toBeVisible()}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Choose a new password")).toBeVisible();
    await expect(canvas.getByLabelText("New password")).toHaveFocus();
    await setPassword(canvasElement, "a long phrase to remember");
    await waitFor(() => expect(args.onDone).toHaveBeenCalled());
  }
}`,...o.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.post("/api/auth/reset-password", () => HttpResponse.json({
        code: "INVALID_TOKEN",
        message: "Invalid token"
      }, {
        status: 400
      }))]
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await setPassword(canvasElement, "a long phrase to remember");
    await expect(await canvas.findByText("This link no longer works. Ask for a new one.")).toBeVisible();
  }
}`,...n.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.post("/api/auth/reset-password", () => HttpResponse.json({
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal error"
      }, {
        status: 500
      }))]
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await setPassword(canvasElement, "a long phrase to remember");
    await expect(await canvas.findByText(/Your password was not set/)).toBeVisible();
    await expect(canvas.getByRole("link", {
      name: "Report an issue"
    })).toBeVisible();
  }
}`,...r.parameters?.docs?.source}}};const re=["ResetPage","LinkNoLongerWorks","ServerFailed"];export{n as LinkNoLongerWorks,o as ResetPage,r as ServerFailed,re as __namedExportsOrder,ne as default};
