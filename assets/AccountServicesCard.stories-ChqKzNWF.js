import{A as d}from"./AccountServicesCard-Ck0qxi30.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./account-service-toggles-CpfqMDnI.js";import"./account-service-choice-smsNL3bM.js";import"./banner-CoytLFwF.js";import"./x-BQ0EIaQU.js";import"./createLucideIcon-cebxmw7o.js";import"./cn-IyxL_b2c.js";import"./button-BBLZgXZ0.js";import"./checkbox-BKGOEV3I.js";import"./check-BqAyOwhW.js";import"./minus-8khfSVPl.js";import"./switch-CBHo31gr.js";import"./bug-report-C4qup25A.js";import"./runtime-config-DBlvo6KV.js";import"./app-info-OFg2FO6R.js";import"./request-breadcrumbs-BxaLaPz5.js";const{expect:t,within:l}=__STORYBOOK_MODULE_TEST__,O={title:"Playground/Shipped/Settings/Accounts/What this account syncs",component:d,parameters:{layout:"padded"},args:{providerName:"Microsoft",offered:["Mail","Calendar"],enabled:["Mail"],consented:["Mail","Calendar"],disabled:!1,refusal:null,onRequestChange:()=>{}}},r={},s={args:{enabled:["Mail","Calendar"]}},o={args:{consented:["Mail"]},play:async({canvasElement:a})=>{const e=l(a);await t(e.getByRole("switch",{name:"Sign in with Microsoft to add calendar"})).toBeVisible()}},c={args:{enabled:["Mail","Calendar"],disabled:!0},play:async({canvasElement:a})=>{const e=l(a);await t(e.getByRole("switch",{name:"Sync calendar"})).toBeDisabled()}},n={args:{refusal:{service:"Calendar",intent:"on",message:"Couldn't open Microsoft's sign-in page. Check your connection, and anything blocking redirects, then try again."}},play:async({canvasElement:a})=>{const e=l(a);await t(e.getByRole("switch",{name:"Sync calendar"})).not.toBeChecked(),await t(e.getByText("Couldn't turn calendar on")).toBeVisible(),await t(e.getByRole("link",{name:"Report an issue"})).toBeVisible()}},i={...n,parameters:{theme:"dark"}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    enabled: ["Mail", "Calendar"]
  }
}`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    consented: ["Mail"]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Sign in with Microsoft to add calendar"
    })).toBeVisible();
  }
}`,...o.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    enabled: ["Mail", "Calendar"],
    disabled: true
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Sync calendar"
    })).toBeDisabled();
  }
}`,...c.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    refusal: {
      service: "Calendar",
      intent: "on",
      message: "Couldn't open Microsoft's sign-in page. Check your connection, and anything blocking redirects, then try again."
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Sync calendar"
    })).not.toBeChecked();
    await expect(canvas.getByText("Couldn't turn calendar on")).toBeVisible();
    await expect(canvas.getByRole("link", {
      name: "Report an issue"
    })).toBeVisible();
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  ...CalendarRefused,
  parameters: {
    theme: "dark"
  }
}`,...i.parameters?.docs?.source}}};const _=["MailOnly","BothOn","CalendarNeedsSignIn","Saving","CalendarRefused","Dark"];export{s as BothOn,o as CalendarNeedsSignIn,n as CalendarRefused,i as Dark,r as MailOnly,c as Saving,_ as __namedExportsOrder,O as default};
