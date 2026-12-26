import{l as m}from"./provider-looks-D_WqU9dR.js";import{A as p}from"./AccountServicesCard-Dk9GUldY.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./account-service-toggles-BAimU5gt.js";import"./calendar-plus-ufM5BQBV.js";import"./createLucideIcon-DFQQEYhr.js";import"./plus-D9iBd2RS.js";import"./account-service-choice-BSrmX6Jm.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useControlled-B6t5pF-q.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./switch-Bu55vzdp.js";import"./bug-report-MAd13cWU.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";const{expect:n,within:l}=__STORYBOOK_MODULE_TEST__,Z={title:"Playground/Shipped/Settings/Accounts/What this account syncs",component:p,parameters:{layout:"padded"},args:{providerName:"Microsoft",offered:["Mail","Calendar"],enabled:["Mail"],consented:["Mail","Calendar"],notes:m("microsoft").notes,disabled:!1,refusal:null,onRequestChange:()=>{}}},r={},o={args:{enabled:["Mail","Calendar"]}},s={args:{consented:["Mail"]},play:async({canvasElement:a})=>{const e=l(a);await n(e.getByRole("button",{name:"Add Microsoft Calendar"})).toBeVisible()}},i={args:{enabled:["Mail","Calendar"],disabled:!0},play:async({canvasElement:a})=>{const e=l(a);await n(e.getByRole("switch",{name:"Calendar"})).toHaveAttribute("aria-disabled","true")}},t={args:{refusal:{service:"Calendar",intent:"on",message:"Couldn't open Microsoft's sign-in page. Check your connection, and anything blocking redirects, then try again."}},play:async({canvasElement:a})=>{const e=l(a);await n(e.getByRole("switch",{name:"Calendar"})).not.toBeChecked(),await n(e.getByText("Couldn't turn calendar on")).toBeVisible(),await n(e.getByRole("link",{name:"Report an issue"})).toBeVisible()}},c={...t,parameters:{theme:"dark"}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    enabled: ["Mail", "Calendar"]
  }
}`,...o.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    consented: ["Mail"]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Add Microsoft Calendar"
    })).toBeVisible();
  }
}`,...s.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    enabled: ["Mail", "Calendar"],
    disabled: true
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("switch", {
      name: "Calendar"
    })).toHaveAttribute("aria-disabled", "true");
  }
}`,...i.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
      name: "Calendar"
    })).not.toBeChecked();
    await expect(canvas.getByText("Couldn't turn calendar on")).toBeVisible();
    await expect(canvas.getByRole("link", {
      name: "Report an issue"
    })).toBeVisible();
  }
}`,...t.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  ...CalendarRefused,
  parameters: {
    theme: "dark"
  }
}`,...c.parameters?.docs?.source}}};const $=["MailOnly","BothOn","CalendarNeedsSignIn","Saving","CalendarRefused","Dark"];export{o as BothOn,s as CalendarNeedsSignIn,t as CalendarRefused,c as Dark,r as MailOnly,i as Saving,$ as __namedExportsOrder,Z as default};
