import{j as s}from"./iframe-AD56Mv96.js";import{S as y,g as u}from"./OnboardingWizard-C3qT2i_r.js";import"./preload-helper-PPVm8Dsz.js";import"./sidebar-BgDK1pOp.js";import"./button-CQZoAGh1.js";import"./cn-9uPUWyqs.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./FloatingRootStore-DovCMPBO.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./visuallyHidden-BI2aS7uD.js";import"./useTimeout-yBjmUrok.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./useScrollLock-CWDnd4AD.js";import"./useValueChanged-DtAD1_3y.js";import"./select-Dte8XZFl.js";import"./chevron-down-TJalW0cz.js";import"./createLucideIcon-B59oU-0Y.js";import"./check-DNgOmhZJ.js";import"./ItemIndicator-CAYfonMY.js";import"./useLabelableId-CWQraR-Z.js";import"./clamp-DyuOe9kr.js";import"./usePositioner-CPTzMfe3.js";import"./ToolbarRootContext-BOZ0Tk6v.js";import"./composite-D-OLORHE.js";import"./client.gen-84yaupxO.js";import"./format-CoGNgaeh.js";import"./category-presentation-CaSbieOE.js";import"./bug-report-Cpj-U-AF.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./alert-D-Qc31Jr.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./input-DF_Z54Qk.js";import"./CompositeItem-B65qie4o.js";import"./useCompositeItem-BH112nKR.js";import"./checkbox-CtU57VTe.js";import"./input-group-D81Jc0ev.js";import"./kbd-DoafJKKe.js";import"./badge-C298_RRD.js";import"./Wizard-xUFGzElT.js";import"./spinner-Dc5coYr8.js";import"./loader-circle-Dq9IqyMI.js";import"./Sheet-Bre8yzsM.js";import"./store-YZjvI25G.js";import"./scrollable-BdVRJQ9z.js";import"./account-service-choice-CC0WXgY-.js";import"./inbox-Dx3gu1YJ.js";import"./mail-Dv89gNPB.js";import"./useHoldUpdates-B2LrPQVz.js";import"./api-DcCm-flr.js";import"./notice-place-Bq3TARh6.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";import"./password-input-D1KepM4v.js";import"./eye-off-DU9SaLZ7.js";import"./error-classifier-CS1jy8Vc.js";const{expect:e,fn:p,screen:m,userEvent:l,waitFor:v,within:c}=__STORYBOOK_MODULE_TEST__,n=u("gmail");if(!n)throw new Error("the gmail preset is missing");const He={title:"Onboarding/Servers",component:y,parameters:{layout:"fullscreen"},decorators:[a=>s.jsx("div",{className:"flex h-dvh flex-col bg-background font-sans text-foreground",children:s.jsx(a,{})})],args:{flow:{title:"Add an account",steps:[{title:"Servers",description:"Where the mail lives."}],activeStep:0,onStepChange:()=>{},onExit:()=>{}},email:"alice@gmail.com",imapConfig:n.imap,smtpConfig:n.smtp,discovered:!0,onContinue:()=>{},onBack:()=>{},onChange:()=>{}}},i={play:async({canvasElement:a})=>{const t=c(a);await e(t.getByLabelText("Provider")).toHaveTextContent("Gmail"),await e(t.getByDisplayValue("imap.gmail.com")).toHaveAttribute("readonly"),await e(t.getByDisplayValue("smtp.gmail.com")).toHaveAttribute("readonly");for(const d of t.getAllByLabelText("Security"))await e(d).toBeDisabled();await e(t.getByText(/2-Step Verification/)).toBeVisible(),await e(t.getByRole("link",{name:"Get an app password"})).toHaveAttribute("href",n.passwordHelp.url)}},o={tags:["!dev"],args:{onContinue:p(),onBack:p()},play:async({args:a,canvasElement:t})=>{c(t).getByLabelText("Provider").focus(),await l.keyboard("{Enter}"),await e(await m.findByRole("option",{name:/Gmail/})).toBeVisible(),await l.keyboard("{Escape}"),await v(()=>e(m.queryByRole("option",{name:/Gmail/})).toBeNull()),await e(a.onContinue).not.toHaveBeenCalled(),await e(a.onBack).not.toHaveBeenCalled()}},r={globals:{viewport:{value:"mobile"}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source},description:{story:"Enter opens the provider's list and Escape closes it; neither moves the step.",...o.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile"
    }
  }
}`,...r.parameters?.docs?.source}}};const Pe=["GmailPreset","ProviderByKeyboard","GmailPresetPhone"];export{i as GmailPreset,r as GmailPresetPhone,o as ProviderByKeyboard,Pe as __namedExportsOrder,He as default};
