import"./i18n-CfQuwhii.js";import{a as l}from"./OfflineProvider-CCmjimhF.js";import"./useTranslation-fpQlfJdI.js";import"./iframe-AD56Mv96.js";import"./preload-helper-PPVm8Dsz.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./confirm-prompt-DPvsZZJi.js";import"./side-panel-A2rf_AFF.js";import"./FloatingRootStore-DovCMPBO.js";import"./button-CQZoAGh1.js";import"./cn-9uPUWyqs.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./visuallyHidden-BI2aS7uD.js";import"./useTimeout-yBjmUrok.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-BRJUvppS.js";import"./use-match-media-DdOTyQdv.js";import"./notice-place-Bq3TARh6.js";import"./pane-DQf28WVc.js";import"./createLucideIcon-B59oU-0Y.js";import"./x-CbrOED-o.js";import"./Sheet-Bre8yzsM.js";import"./useScrollLock-CWDnd4AD.js";import"./store-YZjvI25G.js";import"./clamp-DyuOe9kr.js";import"./scrollable-BdVRJQ9z.js";import"./composite-D-OLORHE.js";import"./DialogRoot-C1980faS.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./triangle-alert-BvnZVvgo.js";import"./button-link-DI_7Fy9u.js";import"./alert-D-Qc31Jr.js";import"./error-banner-context-Bltqi20m.js";import"./bug-report-Cpj-U-AF.js";import"./error-banners-DHdy7NpO.js";import"./api-DcCm-flr.js";const{expect:a,fn:i,userEvent:m,within:s}=__STORYBOOK_MODULE_TEST__,X={title:"App/Offline & downloads/Startup failure",component:l,args:{error:new Error("Offline storage format changed. Remove downloads before continuing."),onRemove:i(async()=>{})}},o={play:async({canvasElement:n,args:e})=>{const r=s(n);await a(r.getByRole("alert")).toHaveTextContent("Offline storage format changed."),await a(r.getByRole("link",{name:"Report an issue"})).toBeVisible(),await a(e.onRemove).not.toHaveBeenCalled(),await m.click(r.getByRole("button",{name:"Remove downloads and reload"})),await a(e.onRemove).toHaveBeenCalledOnce()}},t={args:{onRemove:i(async()=>{throw new Error("Storage unavailable")})},play:async({canvasElement:n})=>{const e=s(n);await m.click(e.getByRole("button",{name:"Remove downloads and reload"})),await a(await e.findByText("Downloads could not be removed. Try again.")).toBeVisible(),await a(e.getByRole("alert")).toHaveTextContent("Storage unavailable")}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Offline storage format changed.");
    await expect(canvas.getByRole("link", {
      name: "Report an issue"
    })).toBeVisible();
    await expect(args.onRemove).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", {
      name: "Remove downloads and reload"
    }));
    await expect(args.onRemove).toHaveBeenCalledOnce();
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
    await expect(canvas.getByRole("alert")).toHaveTextContent("Storage unavailable");
  }
}`,...t.parameters?.docs?.source}}};const Z=["IncompatibleDownloads","RemoveFailed"];export{o as IncompatibleDownloads,t as RemoveFailed,Z as __namedExportsOrder,X as default};
