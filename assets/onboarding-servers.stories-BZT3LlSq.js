import{h as n,g as p}from"./OnboardingWizard-BWr1vCCB.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./react-query.gen-CXxwWB4H.js";import"./client.gen-84yaupxO.js";import"./account-service-choice-smsNL3bM.js";import"./banner-CoytLFwF.js";import"./x-BQ0EIaQU.js";import"./createLucideIcon-cebxmw7o.js";import"./cn-IyxL_b2c.js";import"./button-BBLZgXZ0.js";import"./checkbox-BKGOEV3I.js";import"./check-BqAyOwhW.js";import"./minus-8khfSVPl.js";import"./field-label-BZXZYHBl.js";import"./input-5ojh7mnW.js";import"./kbd-WYWhtgja.js";import"./security-select-DqbNJ8nj.js";import"./select-CxpMJ3Ju.js";import"./chevron-down-f5ORy7GY.js";import"./wizard-Bg_C-VbN.js";import"./badge-CR_UsMk8.js";import"./card-DHX8Zljp.js";import"./inbox-DL4_G7mX.js";import"./loader-circle-D72zYNwN.js";import"./mail-BrYjS5O1.js";import"./useMutation-BYrMMOWv.js";import"./app-password-hint-BHfIlXdp.js";import"./password-input-BPtoADey.js";import"./eye-off-DQrDIjeM.js";const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,o=p("gmail");if(!o)throw new Error("the gmail preset is missing");const M={title:"Playground/Shipped/Onboarding/Servers",component:n,parameters:{layout:"fullscreen"},args:{email:"alice@gmail.com",imapConfig:o.imap,smtpConfig:o.smtp,discovered:!0,onContinue:()=>{},onBack:()=>{},onChange:()=>{}}},a={play:async({canvasElement:r})=>{const e=m(r);await t(e.getByLabelText("Provider")).toHaveValue("gmail"),await t(e.getByDisplayValue("imap.gmail.com")).toHaveAttribute("readonly"),await t(e.getByDisplayValue("smtp.gmail.com")).toHaveAttribute("readonly");for(const s of e.getAllByLabelText("Security"))await t(s).toBeDisabled();await t(e.getByText(/2-Step Verification/)).toBeVisible(),await t(e.getByRole("link",{name:"Get an app password"})).toHaveAttribute("href",o.passwordHelp.url)}},i={globals:{viewport:{value:"mobile"}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
