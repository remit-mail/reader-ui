import"./i18n-jl30Gx-o.js";import{a as c}from"./OfflineProvider-CKymBgeA.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./app-info-OFg2FO6R.js";import"./useTranslation-C97wRMZP.js";import"./iframe-ClOepYeZ.js";import"./preload-helper-PPVm8Dsz.js";import"./banner-dafb40Y6.js";import"./cn-IyxL_b2c.js";import"./button-ABMDeNsj.js";import"./x-_R9tB-zD.js";import"./createLucideIcon-B-JOS_DK.js";import"./confirm-dialog-Bma0Ms0T.js";import"./overlay-scope-ByRjXd3W.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-D2VBfPOl.js";import"./dialog-backdrop-DWZKSMPu.js";const{expect:n,fn:i,userEvent:s,within:l}=__STORYBOOK_MODULE_TEST__,h={title:"Playground/Shipped/Downloads/Startup failure",component:c,args:{onRemove:i()}},a={play:async({canvasElement:t,args:e})=>{const r=l(t);await n(r.getByRole("alert")).toBeVisible(),await n(e.onRemove).not.toHaveBeenCalled(),await s.click(r.getByRole("button",{name:"Remove downloads and reload"})),await n(e.onRemove).toHaveBeenCalledOnce()}},o={args:{onRemove:i(async()=>{throw new Error("Storage unavailable")})},play:async({canvasElement:t})=>{const e=l(t);await s.click(e.getByRole("button",{name:"Remove downloads and reload"})),await n(await e.findByText("Downloads could not be removed. Try again.")).toBeVisible()}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};const D=["IncompatibleDownloads","RemoveFailed"];export{a as IncompatibleDownloads,o as RemoveFailed,D as __namedExportsOrder,h as default};
