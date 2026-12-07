import{C as o}from"./compose-smtp-missing-banner-DoaONPmR.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./arrow-right-GeHNaOBm.js";import"./createLucideIcon-cebxmw7o.js";import"./triangle-alert-D3TypQHQ.js";const{expect:s,fn:n,userEvent:r,within:i}=__STORYBOOK_MODULE_TEST__,d={title:"Mail/Compose/Parts",component:o,parameters:{layout:"padded",docs:{description:{component:`The selected account has no SMTP host. Send stays pressable and explains
itself; this says the same thing before the user reaches for it, and carries
the way out rather than leaving them to find Settings.`}}},args:{onConfigure:n().mockName("onConfigure")}},e={tags:["!dev"],args:{onConfigure:n()},play:async({args:a,canvasElement:t})=>{await r.click(i(t).getByRole("button",{name:/Configure SMTP/})),await s(a.onConfigure).toHaveBeenCalled()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  args: {
    onConfigure: fn()
  },
  play: async ({
    args,
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /Configure SMTP/
    }));
    await expect(args.onConfigure).toHaveBeenCalled();
  }
}`,...e.parameters?.docs?.source}}};const h=["TheWayOutIsReachable"];export{e as TheWayOutIsReachable,h as __namedExportsOrder,d as default};
