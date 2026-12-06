import{h as p}from"./index-aAt7vqfu.js";import{R as l}from"./ResetPasswordPage-jYsEdmY0.js";import{H as m}from"./iframe-ClOepYeZ.js";import"./auth-card-B8VIeMnX.js";import"./cn-IyxL_b2c.js";import"./auth-footer-sAMDHCby.js";import"./auth-hero-BKBCvfcW.js";import"./banner-dafb40Y6.js";import"./button-ABMDeNsj.js";import"./x-_R9tB-zD.js";import"./createLucideIcon-B-JOS_DK.js";import"./password-input-CkOlCqbY.js";import"./input-YsmFN_wd.js";import"./eye-off-D5ztH29y.js";import"./bug-report-C4qup25A.js";import"./runtime-config-DBlvo6KV.js";import"./app-info-OFg2FO6R.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./error-classifier-j7RTBaK7.js";import"./api-vk2Vs72t.js";import"./session-ClJxbk7y.js";import"./pwa-update-D9VZHS8J.js";import"./account-menu-mode-BasN4dCS.js";import"./fatal-error-C0PEUacu.js";import"./session-storage-DiCHMlOH.js";import"./preload-helper-PPVm8Dsz.js";const{expect:s,fn:d,userEvent:w,waitFor:u,within:i}=__STORYBOOK_MODULE_TEST__,g=p.post("/api/auth/reset-password",()=>m.json({status:!0})),Y={title:"Playground/Shipped/Sign in/Reset link",component:l,args:{token:"q8Zr2w1kVb0x",onDone:d()},parameters:{layout:"fullscreen",msw:{handlers:[g]}}},c=async(e,a)=>{const t=i(e);await w.type(await t.findByLabelText("New password"),a),await w.click(t.getByRole("button",{name:"Set password"}))},n={play:async({args:e,canvasElement:a})=>{const t=i(a);await s(await t.findByText("Choose a new password")).toBeVisible(),await s(t.getByLabelText("New password")).toHaveFocus(),await c(a,"a long phrase to remember"),await u(()=>s(e.onDone).toHaveBeenCalled())}},o={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INVALID_TOKEN",message:"Invalid token"},{status:400}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await s(await a.findByText("This link no longer works. Ask for a new one.")).toBeVisible()}},r={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INTERNAL_SERVER_ERROR",message:"Internal error"},{status:500}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await s(await a.findByText(/Your password was not set/)).toBeVisible(),await s(a.getByRole("link",{name:"Report an issue"})).toBeVisible()}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};const W=["ResetPage","LinkNoLongerWorks","ServerFailed"];export{o as LinkNoLongerWorks,n as ResetPage,r as ServerFailed,W as __namedExportsOrder,Y as default};
