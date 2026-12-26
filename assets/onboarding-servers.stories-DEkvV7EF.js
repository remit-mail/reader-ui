import{j as p}from"./iframe-CupnK-LR.js";import{S as y,g as u}from"./OnboardingWizard-DAQBSMpP.js";import"./preload-helper-PPVm8Dsz.js";import"./sidebar-BdH1PeyR.js";import"./client.gen-84yaupxO.js";import"./enums-DnN4MaBU.js";import"./category-presentation-BH8V4nx6.js";import"./format-Dt3FAV2-.js";import"./bug-report-MAd13cWU.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./account-service-choice-BSrmX6Jm.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useControlled-B6t5pF-q.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./input-group-BMNfQXvW.js";import"./kbd-zdqtwQ-E.js";import"./wizard-CW15_I-W.js";import"./badge-BS4pm0_1.js";import"./select-DvjMC_9U.js";import"./chevron-down-O21KVgeM.js";import"./chevron-up-BKWXEfJI.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./isElementDisabled-CwHw_lZC.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollEdges-P7OyAcRq.js";import"./clamp-DyuOe9kr.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./inertValue-C8JTnffY.js";import"./CompositeList-CKemDRWv.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./flow-steps-D7SPi9ns.js";import"./calendar-days-DYYRIxZZ.js";import"./inbox-3JSwJdT_.js";import"./info-BZB0Kc5B.js";import"./loader-circle-CY2Txv76.js";import"./mail-DfVncj5I.js";import"./useHoldUpdates-CVgftpQK.js";import"./api-DcCm-flr.js";import"./notice-place-CvJ6_FIs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./Wizard-BemdGgzw.js";import"./spinner-dlqP9a-N.js";import"./Sheet-KXT8gwS-.js";import"./DialogTitle-BkIqNdg-.js";import"./store-BXstjXp3.js";import"./scrollable-CA3ZeeTv.js";import"./provider-looks-D_WqU9dR.js";import"./app-password-hint-HW7ofAYS.js";import"./password-input-DGasGAwo.js";import"./eye-off-DBU-6i9R.js";import"./error-classifier-FzcFreXd.js";const{expect:t,fn:m,screen:s,userEvent:l,waitFor:v,within:c}=__STORYBOOK_MODULE_TEST__,n=u("gmail");if(!n)throw new Error("the gmail preset is missing");const Jt={title:"Playground/Shipped/Onboarding/Servers",component:y,parameters:{layout:"fullscreen"},decorators:[o=>p.jsx("div",{className:"flex h-dvh flex-col bg-background font-sans text-foreground",children:p.jsx(o,{})})],args:{flow:{title:"Add an account",steps:[{title:"Servers",description:"Where the mail lives."}],activeStep:0,onStepChange:()=>{},onExit:()=>{}},email:"alice@gmail.com",imapConfig:n.imap,smtpConfig:n.smtp,discovered:!0,onContinue:()=>{},onBack:()=>{},onChange:()=>{}}},i={play:async({canvasElement:o})=>{const e=c(o);await t(e.getByLabelText("Provider")).toHaveTextContent("Gmail"),await t(e.getByDisplayValue("imap.gmail.com")).toHaveAttribute("readonly"),await t(e.getByDisplayValue("smtp.gmail.com")).toHaveAttribute("readonly");for(const d of e.getAllByLabelText("Security"))await t(d).toBeDisabled();await t(e.getByText(/2-Step Verification/)).toBeVisible(),await t(e.getByRole("link",{name:"Get an app password"})).toHaveAttribute("href",n.passwordHelp.url)}},a={tags:["!dev"],args:{onContinue:m(),onBack:m()},play:async({args:o,canvasElement:e})=>{c(e).getByLabelText("Provider").focus(),await l.keyboard("{Enter}"),await t(await s.findByRole("option",{name:/Gmail/})).toBeVisible(),await l.keyboard("{Escape}"),await v(()=>t(s.queryByRole("option",{name:/Gmail/})).toBeNull()),await t(o.onContinue).not.toHaveBeenCalled(),await t(o.onBack).not.toHaveBeenCalled()}},r={globals:{viewport:{value:"mobile"}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText("Provider")).toHaveTextContent("Gmail");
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
}`,...i.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  args: {
    onContinue: fn(),
    onBack: fn()
  },
  play: async ({
    args,
    canvasElement
  }) => {
    within(canvasElement).getByLabelText("Provider").focus();
    await userEvent.keyboard("{Enter}");
    await expect(await screen.findByRole("option", {
      name: /Gmail/
    })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("option", {
      name: /Gmail/
    })).toBeNull());
    await expect(args.onContinue).not.toHaveBeenCalled();
    await expect(args.onBack).not.toHaveBeenCalled();
  }
}`,...a.parameters?.docs?.source},description:{story:"Enter opens the provider's list and Escape closes it; neither moves the step.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile"
    }
  }
}`,...r.parameters?.docs?.source}}};const Qt=["GmailPreset","ProviderByKeyboard","GmailPresetPhone"];export{i as GmailPreset,r as GmailPresetPhone,a as ProviderByKeyboard,Qt as __namedExportsOrder,Jt as default};
