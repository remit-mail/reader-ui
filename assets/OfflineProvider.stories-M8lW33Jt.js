import"./i18n-YoZI7wqN.js";import{a as s}from"./OfflineProvider-BH_MGZWz.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./useTranslation-C-u6fwGB.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./confirm-prompt-Dk0pwYgk.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-CKKTfPOi.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./error-banner-context-Dcmbc3vC.js";import"./bug-report-MAd13cWU.js";const{expect:a,fn:i,userEvent:m,within:p}=__STORYBOOK_MODULE_TEST__,mo={title:"Playground/Shipped/Downloads/Startup failure",component:s,args:{onRemove:i()}},e={play:async({canvasElement:n,args:o})=>{const r=p(n);await a(r.getByRole("alert")).toBeVisible(),await a(o.onRemove).not.toHaveBeenCalled(),await m.click(r.getByRole("button",{name:"Remove downloads and reload"})),await a(o.onRemove).toHaveBeenCalledOnce()}},t={args:{onRemove:i(async()=>{throw new Error("Storage unavailable")})},play:async({canvasElement:n})=>{const o=p(n);await m.click(o.getByRole("button",{name:"Remove downloads and reload"})),await a(await o.findByText("Downloads could not be removed. Try again.")).toBeVisible()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toBeVisible();
    await expect(args.onRemove).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", {
      name: "Remove downloads and reload"
    }));
    await expect(args.onRemove).toHaveBeenCalledOnce();
  }
}`,...e.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    onRemove: fn(async () => {
      throw new Error("Storage unavailable");
    })
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Remove downloads and reload"
    }));
    await expect(await canvas.findByText("Downloads could not be removed. Try again.")).toBeVisible();
  }
}`,...t.parameters?.docs?.source}}};const po=["IncompatibleDownloads","RemoveFailed"];export{e as IncompatibleDownloads,t as RemoveFailed,po as __namedExportsOrder,mo as default};
