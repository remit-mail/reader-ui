import"./i18n-fjxnm6Bo.js";import{a as c}from"./OfflineProvider-Dy8gbSS7.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./app-info-OFg2FO6R.js";import"./useTranslation-gGs3xbI3.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./banner-CoytLFwF.js";import"./x-BQ0EIaQU.js";import"./createLucideIcon-cebxmw7o.js";import"./cn-IyxL_b2c.js";import"./button-BBLZgXZ0.js";import"./confirm-dialog-DjpN6BSD.js";import"./overlay-scope-CzL74yMH.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-DCx9g8B5.js";import"./dialog-backdrop-vq31R1vt.js";const{expect:n,fn:i,userEvent:s,within:l}=__STORYBOOK_MODULE_TEST__,h={title:"Playground/Shipped/Downloads/Startup failure",component:c,args:{onRemove:i()}},a={play:async({canvasElement:t,args:e})=>{const r=l(t);await n(r.getByRole("alert")).toBeVisible(),await n(e.onRemove).not.toHaveBeenCalled(),await s.click(r.getByRole("button",{name:"Remove downloads and reload"})),await n(e.onRemove).toHaveBeenCalledOnce()}},o={args:{onRemove:i(async()=>{throw new Error("Storage unavailable")})},play:async({canvasElement:t})=>{const e=l(t);await s.click(e.getByRole("button",{name:"Remove downloads and reload"})),await n(await e.findByText("Downloads could not be removed. Try again.")).toBeVisible()}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
