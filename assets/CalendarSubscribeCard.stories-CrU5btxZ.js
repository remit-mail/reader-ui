import"./i18n-YoZI7wqN.js";import{C as p}from"./CalendarSubscribeCard-BVf21n9e.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./useTranslation-C-u6fwGB.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./card-Bj8V9Vm_.js";import"./cn-9uPUWyqs.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./calendar-plus-ufM5BQBV.js";import"./useHoldUpdates-CVgftpQK.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./api-DcCm-flr.js";import"./format-Dt3FAV2-.js";import"./enums-DnN4MaBU.js";import"./calendar-route-CTRhbI8B.js";import"./calendar-range-z7Cy7o0V.js";import"./wizard-steps-DCjXtD_0.js";import"./filter-rule-Ytcs8fS-.js";import"./with-selector-CL8YL9tX.js";import"./folder-role-BoP6c2Q2.js";import"./archive-D-ophUrp.js";import"./file-text-CH2L6TZi.js";import"./inbox-3JSwJdT_.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./star-oWyN1JBF.js";import"./trash-PLN4anYc.js";import"./folder-tree-lS__Eg2V.js";import"./folder-roles-Bqfsa-MG.js";import"./client.gen-84yaupxO.js";const{expect:i,fn:m,userEvent:o,within:c}=__STORYBOOK_MODULE_TEST__,de={title:"Playground/Shipped/Settings/Calendars/Subscribe to a calendar",component:p,parameters:{layout:"padded",docs:{description:{component:`Settings › Calendars: subscribing to another calendar's read-only iCal
address (#1261). The server reads the feed before creating anything, so a
refusal means nothing was added.`}}},args:{isBusy:!1,error:void 0,onSubscribe:m()}},a={play:async({canvasElement:n,args:s})=>{const e=c(n);await o.click(e.getByRole("button",{name:"Subscribe"})),await i(e.getByLabelText("Calendar address")).toHaveFocus(),await i(s.onSubscribe).not.toHaveBeenCalled()}},r={play:async({canvasElement:n,args:s})=>{const e=c(n);await o.type(e.getByLabelText("Calendar name"),"Harbour rota"),await o.type(e.getByLabelText("Calendar address"),"webcal://calendar.example/harbour/basic.ics"),await o.click(e.getByRole("button",{name:"Subscribe"})),await i(s.onSubscribe).toHaveBeenCalledWith({displayName:"Harbour rota",url:"webcal://calendar.example/harbour/basic.ics"},i.any(Function))}},t={args:{isBusy:!0}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Subscribe"
    }));
    await expect(canvas.getByLabelText("Calendar address")).toHaveFocus();
    await expect(args.onSubscribe).not.toHaveBeenCalled();
  }
}`,...a.parameters?.docs?.source},description:{story:"Empty: the browser itself points at the field that is missing.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("Calendar name"), "Harbour rota");
    await userEvent.type(canvas.getByLabelText("Calendar address"), "webcal://calendar.example/harbour/basic.ics");
    await userEvent.click(canvas.getByRole("button", {
      name: "Subscribe"
    }));
    await expect(args.onSubscribe).toHaveBeenCalledWith({
      displayName: "Harbour rota",
      url: "webcal://calendar.example/harbour/basic.ics"
    }, expect.any(Function));
  }
}`,...r.parameters?.docs?.source},description:{story:"Filled in and sent.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    isBusy: true
  }
}`,...t.parameters?.docs?.source},description:{story:"The feed is being read.",...t.parameters?.docs?.description}}};const be=["Empty","Filled","Subscribing"];export{a as Empty,r as Filled,t as Subscribing,be as __namedExportsOrder,de as default};
