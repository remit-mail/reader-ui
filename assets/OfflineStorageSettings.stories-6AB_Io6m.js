import"./i18n-DmCtT_jS.js";import{a as m}from"./OfflineStorageSettings-cigIi8x0.js";import"./useTranslation-CiTkcXB_.js";import"./iframe-BA_n3tO2.js";import"./preload-helper-PPVm8Dsz.js";import"./button-D7MWQNk6.js";import"./cn-IyxL_b2c.js";import"./checkbox-D5-vJY7d.js";import"./check-BWeVqyGW.js";import"./createLucideIcon-AWDdwIHk.js";import"./minus-GTL0V5_d.js";import"./app-info-OFg2FO6R.js";import"./offline-choice-CTHxKxeL.js";import"./pwa-update-D9VZHS8J.js";const{expect:e,fn:c,userEvent:l,within:f}=__STORYBOOK_MODULE_TEST__,k={title:"Playground/Shipped/Settings/Advanced/Downloads",component:m,args:{offline:!0,onToggleOffline:c(),usage:12582912,onRemove:c()}},n={play:async({canvasElement:t,args:a})=>{const i=f(t);await e(i.getByText("Downloaded mail: 12.0 MiB used")).toBeVisible(),await e(a.onRemove).not.toHaveBeenCalled(),await l.click(i.getByRole("button",{name:"Remove downloads"})),await e(a.onRemove).toHaveBeenCalledOnce(),await e(i.queryByText(/Session verified|may be removed|Keep downloads/)).toBeNull()}},o={args:{refreshOff:!1,onDisableRefresh:c()},play:async({canvasElement:t,args:a})=>{await l.click(f(t).getByRole("button",{name:"Turn off background refresh"})),await e(a.onDisableRefresh).toHaveBeenCalledOnce()}},r={args:{refreshOff:!0}},s={args:{offline:!1}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    args
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Downloaded mail: 12.0 MiB used")).toBeVisible();
    await expect(args.onRemove).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", {
      name: "Remove downloads"
    }));
    await expect(args.onRemove).toHaveBeenCalledOnce();
    await expect(canvas.queryByText(/Session verified|may be removed|Keep downloads/)).toBeNull();
  }
}`,...n.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    refreshOff: false,
    onDisableRefresh: fn()
  },
  play: async ({
    canvasElement,
    args
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "Turn off background refresh"
    }));
    await expect(args.onDisableRefresh).toHaveBeenCalledOnce();
  }
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    refreshOff: true
  }
}`,...r.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    offline: false
  }
}`,...s.parameters?.docs?.source}}};const D=["Downloads","BackgroundRefresh","BackgroundRefreshOff","OfflineOff"];export{o as BackgroundRefresh,r as BackgroundRefreshOff,n as Downloads,s as OfflineOff,D as __namedExportsOrder,k as default};
