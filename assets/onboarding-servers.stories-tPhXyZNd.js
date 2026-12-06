import{h as n,g as p}from"./OnboardingWizard-dVRx2AKi.js";import"./iframe-ClOepYeZ.js";import"./preload-helper-PPVm8Dsz.js";import"./react-query.gen-BH7-qOC6.js";import"./client.gen-84yaupxO.js";import"./account-service-choice-C46UUVvx.js";import"./banner-dafb40Y6.js";import"./cn-IyxL_b2c.js";import"./button-ABMDeNsj.js";import"./x-_R9tB-zD.js";import"./createLucideIcon-B-JOS_DK.js";import"./checkbox-CMYcMTSG.js";import"./check-TfiN-s93.js";import"./minus-BEGIEs1b.js";import"./field-label-CX3TsLZB.js";import"./input-YsmFN_wd.js";import"./kbd-BtVdqYAT.js";import"./security-select-DifDm5p6.js";import"./select-BCaI9Rzt.js";import"./chevron-down-D1JNC241.js";import"./wizard-HFr-vndY.js";import"./badge-BSnxnnKQ.js";import"./card-CTFQ-pXE.js";import"./useMutation-DcoUlMN2.js";import"./app-password-hint-DI-EsEKH.js";import"./password-input-CkOlCqbY.js";import"./eye-off-D5ztH29y.js";import"./mail-CfvX7_UW.js";import"./loader-circle-DLv5HLMn.js";import"./inbox-w5YyUboX.js";const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,o=p("gmail");if(!o)throw new Error("the gmail preset is missing");const M={title:"Playground/Shipped/Onboarding/Servers",component:n,parameters:{layout:"fullscreen"},args:{email:"alice@gmail.com",imapConfig:o.imap,smtpConfig:o.smtp,discovered:!0,onContinue:()=>{},onBack:()=>{},onChange:()=>{}}},a={play:async({canvasElement:r})=>{const e=m(r);await t(e.getByLabelText("Provider")).toHaveValue("gmail"),await t(e.getByDisplayValue("imap.gmail.com")).toHaveAttribute("readonly"),await t(e.getByDisplayValue("smtp.gmail.com")).toHaveAttribute("readonly");for(const s of e.getAllByLabelText("Security"))await t(s).toBeDisabled();await t(e.getByText(/2-Step Verification/)).toBeVisible(),await t(e.getByRole("link",{name:"Get an app password"})).toHaveAttribute("href",o.passwordHelp.url)}},i={globals:{viewport:{value:"mobile"}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
