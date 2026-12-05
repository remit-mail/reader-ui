import{h as n,g as p}from"./OnboardingWizard-Bn47xTfq.js";import"./iframe-BA_n3tO2.js";import"./preload-helper-PPVm8Dsz.js";import"./react-query.gen-DZsXYsuo.js";import"./client.gen-84yaupxO.js";import"./account-service-choice-DkMr9vO3.js";import"./banner-Ckxxzers.js";import"./cn-IyxL_b2c.js";import"./button-D7MWQNk6.js";import"./x-D1_Vh8Dq.js";import"./createLucideIcon-AWDdwIHk.js";import"./checkbox-D5-vJY7d.js";import"./check-BWeVqyGW.js";import"./minus-GTL0V5_d.js";import"./field-label-D6aeyOB-.js";import"./input-DXk7H6a0.js";import"./kbd-Ceg9t7jr.js";import"./security-select-C5Q53bC8.js";import"./select-BSH-di4C.js";import"./chevron-down-C3zh1iBz.js";import"./wizard-DgY4Mnby.js";import"./badge-B53r12g_.js";import"./card-OSX7E5Xk.js";import"./useMutation-CkEQt1Yi.js";import"./app-password-hint-tRFFF7E7.js";import"./password-input-BnxXuNyq.js";import"./eye-off-CYkfYGwk.js";import"./mail-BEfEEkO9.js";import"./loader-circle-DIDYfz7K.js";import"./inbox-Dcy7lFhm.js";const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,o=p("gmail");if(!o)throw new Error("the gmail preset is missing");const M={title:"Playground/Shipped/Onboarding/Servers",component:n,parameters:{layout:"fullscreen"},args:{email:"alice@gmail.com",imapConfig:o.imap,smtpConfig:o.smtp,discovered:!0,onContinue:()=>{},onBack:()=>{},onChange:()=>{}}},a={play:async({canvasElement:r})=>{const e=m(r);await t(e.getByLabelText("Provider")).toHaveValue("gmail"),await t(e.getByDisplayValue("imap.gmail.com")).toHaveAttribute("readonly"),await t(e.getByDisplayValue("smtp.gmail.com")).toHaveAttribute("readonly");for(const s of e.getAllByLabelText("Security"))await t(s).toBeDisabled();await t(e.getByText(/2-Step Verification/)).toBeVisible(),await t(e.getByRole("link",{name:"Get an app password"})).toHaveAttribute("href",o.passwordHelp.url)}},i={globals:{viewport:{value:"mobile"}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText("Provider")).toHaveValue("gmail");
    await expect(canvas.getByDisplayValue("imap.gmail.com")).toHaveAttribute("readonly");
    await expect(canvas.getByDisplayValue("smtp.gmail.com")).toHaveAttribute("readonly");
    for (const security of canvas.getAllByLabelText("Security")) {
      await expect(security).toBeDisabled();
    }
    await expect(canvas.getByText(/2-Step Verification/)).toBeVisible();
    await expect(canvas.getByRole("link", {
      name: "Get an app password"
    })).toHaveAttribute("href", gmail.passwordHelp.url);
  }
}`,...a.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile"
    }
  }
}`,...i.parameters?.docs?.source}}};const U=["GmailPreset","GmailPresetPhone"];export{a as GmailPreset,i as GmailPresetPhone,U as __namedExportsOrder,M as default};
