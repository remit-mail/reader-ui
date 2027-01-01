import{h as p}from"./index-Vewnw1e0.js";import{R as l}from"./ResetPasswordPage-YJ1hRg9_.js";import{H as m}from"./iframe-AD56Mv96.js";import"./auth-hero-C43EVCp5.js";import"./cn-9uPUWyqs.js";import"./account-menu-mode-DSib5DsJ.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./createLucideIcon-B59oU-0Y.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./card-DI6xykCw.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./password-input-D1KepM4v.js";import"./input-group-D81Jc0ev.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./eye-off-DU9SaLZ7.js";import"./info-Bf5HjZmQ.js";import"./bug-report-Cpj-U-AF.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./error-classifier-CS1jy8Vc.js";import"./api-DcCm-flr.js";import"./fatal-error-DteYaBGY.js";import"./preload-helper-PPVm8Dsz.js";const{expect:t,fn:d,userEvent:w,waitFor:u,within:i}=__STORYBOOK_MODULE_TEST__,g=p.post("/api/auth/reset-password",()=>m.json({status:!0})),J={title:"Sign in/Reset link",component:l,args:{token:"q8Zr2w1kVb0x",onDone:d()},parameters:{layout:"fullscreen",msw:{handlers:[g]}}},c=async(e,a)=>{const s=i(e);await w.type(await s.findByLabelText("New password"),a),await w.click(s.getByRole("button",{name:"Set password"}))},o={play:async({args:e,canvasElement:a})=>{const s=i(a);await t(await s.findByText("Choose a new password")).toBeVisible(),await t(s.getByLabelText("New password")).toHaveFocus(),await c(a,"a long phrase to remember"),await u(()=>t(e.onDone).toHaveBeenCalled())}},n={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INVALID_TOKEN",message:"Invalid token"},{status:400}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await t(await a.findByText("This link no longer works. Ask for a new one.")).toBeVisible()}},r={parameters:{msw:{handlers:[p.post("/api/auth/reset-password",()=>m.json({code:"INTERNAL_SERVER_ERROR",message:"Internal error"},{status:500}))]}},play:async({canvasElement:e})=>{const a=i(e);await c(e,"a long phrase to remember"),await t(await a.findByText(/Your password was not set/)).toBeVisible(),await t(a.getByRole("link",{name:"Report an issue"})).toBeVisible()}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};const Q=["ResetPage","LinkNoLongerWorks","ServerFailed"];export{n as LinkNoLongerWorks,o as ResetPage,r as ServerFailed,Q as __namedExportsOrder,J as default};
