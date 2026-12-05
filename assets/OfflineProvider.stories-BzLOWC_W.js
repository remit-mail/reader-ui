import"./i18n-DmCtT_jS.js";import{a as c}from"./OfflineProvider-CfCQTz9c.js";import"./useTranslation-CiTkcXB_.js";import"./iframe-BA_n3tO2.js";import"./preload-helper-PPVm8Dsz.js";import"./banner-Ckxxzers.js";import"./cn-IyxL_b2c.js";import"./button-D7MWQNk6.js";import"./x-D1_Vh8Dq.js";import"./createLucideIcon-AWDdwIHk.js";import"./confirm-dialog-C1nYqVie.js";import"./overlay-scope-BoZcHhZA.js";import"./keymap-dispatch-DTaqnLKC.js";import"./use-modal-focus-B8KERy2n.js";import"./dialog-backdrop-B7bqQ1kX.js";import"./app-info-OFg2FO6R.js";const{expect:o,fn:s,userEvent:i,within:l}=__STORYBOOK_MODULE_TEST__,_={title:"Playground/Shipped/Downloads/Startup failure",component:c,args:{onRemove:s()}},a={play:async({canvasElement:t,args:e})=>{const r=l(t);await o(r.getByRole("alert")).toBeVisible(),await o(e.onRemove).not.toHaveBeenCalled(),await i.click(r.getByRole("button",{name:"Remove downloads and reload"})),await o(e.onRemove).toHaveBeenCalledOnce()}},n={args:{onRemove:s(async()=>{throw new Error("Storage unavailable")})},play:async({canvasElement:t})=>{const e=l(t);await i.click(e.getByRole("button",{name:"Remove downloads and reload"})),await o(await e.findByText("Downloads could not be removed. Try again.")).toBeVisible()}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};const T=["IncompatibleDownloads","RemoveFailed"];export{a as IncompatibleDownloads,n as RemoveFailed,T as __namedExportsOrder,_ as default};
