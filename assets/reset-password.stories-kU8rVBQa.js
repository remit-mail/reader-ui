import{h as p}from"./index-UR0WPRH8.js";import{R as l}from"./ResetPasswordPage-DC-x7Ms8.js";import{H as m}from"./iframe-BA_n3tO2.js";import"./auth-card-_aeDd7Dt.js";import"./cn-IyxL_b2c.js";import"./auth-footer-sDWrB6V6.js";import"./auth-hero-D_VyzO65.js";import"./banner-Ckxxzers.js";import"./button-D7MWQNk6.js";import"./x-D1_Vh8Dq.js";import"./createLucideIcon-AWDdwIHk.js";import"./password-input-BnxXuNyq.js";import"./input-DXk7H6a0.js";import"./eye-off-CYkfYGwk.js";import"./bug-report-DOcZ9nUF.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./app-info-OFg2FO6R.js";import"./error-classifier-7w12ua3W.js";import"./api-f91tCyDc.js";import"./pwa-update-D9VZHS8J.js";import"./account-menu-mode-5leecfe3.js";import"./fatal-error-CvkLTItq.js";import"./network-error-tuI5IsFH.js";import"./session-storage-DiCHMlOH.js";import"./preload-helper-PPVm8Dsz.js";const{expect:s,fn:d,userEvent:w,waitFor:u,within:i}=__STORYBOOK_MODULE_TEST__,g=p.post("/api/auth/reset-password",()=>m.json({status:!0})),K={title:"Playground/Shipped/Sign in/Reset link",component:l,args:{token:"q8Zr2w1kVb0x",onDone:d()},parameters:{layout:"fullscreen",msw:{handlers:[g]}}},c=async(e,a)=>{const t=i(e);await w.type(await t.findByLabelText("New password"),a),await w.click(t.getByRole("button",{name:"Set password"}))},n={play:async({args:e,canvasElement:a})=>{const t=i(a);await s(await t.findByText("Choose a new password")).toBeVisible(),await s(t.getByLabelText("New password")).toHaveFocus(),await c(a,"a long phrase to remember"),await u(()=>s(e.onDone).toHaveBeenCalled())}},o={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INVALID_TOKEN",message:"Invalid token"},{status:400}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await s(await a.findByText("This link no longer works. Ask for a new one.")).toBeVisible()}},r={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INTERNAL_SERVER_ERROR",message:"Internal error"},{status:500}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await s(await a.findByText(/Your password was not set/)).toBeVisible(),await s(a.getByRole("link",{name:"Report an issue"})).toBeVisible()}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};const Y=["ResetPage","LinkNoLongerWorks","ServerFailed"];export{o as LinkNoLongerWorks,n as ResetPage,r as ServerFailed,Y as __namedExportsOrder,K as default};
