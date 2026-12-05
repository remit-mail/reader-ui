import{A as d}from"./AccountServicesCard-Csfv4Wyk.js";import"./iframe-BA_n3tO2.js";import"./preload-helper-PPVm8Dsz.js";import"./account-service-toggles-Dx0Qe5UT.js";import"./account-service-choice-DkMr9vO3.js";import"./banner-Ckxxzers.js";import"./cn-IyxL_b2c.js";import"./button-D7MWQNk6.js";import"./x-D1_Vh8Dq.js";import"./createLucideIcon-AWDdwIHk.js";import"./checkbox-D5-vJY7d.js";import"./check-BWeVqyGW.js";import"./minus-GTL0V5_d.js";import"./switch-SHfPcFn9.js";import"./bug-report-DOcZ9nUF.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./app-info-OFg2FO6R.js";const{expect:t,within:l}=__STORYBOOK_MODULE_TEST__,E={title:"Playground/Shipped/Settings/Accounts/What this account syncs",component:d,parameters:{layout:"padded"},args:{providerName:"Microsoft",offered:["Mail","Calendar"],enabled:["Mail"],consented:["Mail","Calendar"],disabled:!1,refusal:null,onRequestChange:()=>{}}},r={},s={args:{enabled:["Mail","Calendar"]}},o={args:{consented:["Mail"]},play:async({canvasElement:a})=>{const e=l(a);await t(e.getByRole("switch",{name:"Sign in with Microsoft to add calendar"})).toBeVisible()}},c={args:{enabled:["Mail","Calendar"],disabled:!0},play:async({canvasElement:a})=>{const e=l(a);await t(e.getByRole("switch",{name:"Sync calendar"})).toBeDisabled()}},n={args:{refusal:{service:"Calendar",intent:"on",message:"Couldn't open Microsoft's sign-in page. Check your connection, and anything blocking redirects, then try again."}},play:async({canvasElement:a})=>{const e=l(a);await t(e.getByRole("switch",{name:"Sync calendar"})).not.toBeChecked(),await t(e.getByText("Couldn't turn calendar on")).toBeVisible(),await t(e.getByRole("link",{name:"Report an issue"})).toBeVisible()}},i={...n,parameters:{theme:"dark"}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};const O=["MailOnly","BothOn","CalendarNeedsSignIn","Saving","CalendarRefused","Dark"];export{s as BothOn,o as CalendarNeedsSignIn,n as CalendarRefused,i as Dark,r as MailOnly,c as Saving,O as __namedExportsOrder,E as default};
