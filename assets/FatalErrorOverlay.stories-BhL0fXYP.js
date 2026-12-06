import{a as n}from"./FatalErrorOverlay-DtkznQx9.js";import"./iframe-ClOepYeZ.js";import"./preload-helper-PPVm8Dsz.js";import"./overlay-scope-ByRjXd3W.js";import"./keymap-dispatch-DTaqnLKC.js";import"./bug-report-C4qup25A.js";import"./runtime-config-DBlvo6KV.js";import"./app-info-OFg2FO6R.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./fatal-error-C0PEUacu.js";import"./api-vk2Vs72t.js";import"./session-ClJxbk7y.js";import"./pwa-update-D9VZHS8J.js";import"./octagon-alert-BcluQ7Le.js";import"./createLucideIcon-B-JOS_DK.js";const{expect:o,within:r}=__STORYBOOK_MODULE_TEST__,w={title:"Playground/Shipped/App/FatalErrorOverlay",component:n,parameters:{layout:"fullscreen"}},i=a=>({error:new Error(a.message),message:"",correlationId:"a1b2c3d4-5678-90ab-cdef-1234567890ab",at:Date.UTC(2024,5,12,10,30),...a}),e={args:{fatal:i({message:"date value is not finite in DateTimeFormat format()",correlationId:"def45678-90ab-cdef-1234-567890abcdef"})},play:async({canvasElement:a})=>{const t=r(a);await o(t.getByRole("link",{name:"Go to inbox"})).toBeVisible(),await o(t.queryByRole("button",{name:"Retry"})).toBeNull()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    fatal: fatal({
      message: "date value is not finite in DateTimeFormat format()",
      correlationId: "def45678-90ab-cdef-1234-567890abcdef"
    })
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", {
      name: "Go to inbox"
    })).toBeVisible();
    await expect(canvas.queryByRole("button", {
      name: "Retry"
    })).toBeNull();
  }
}`,...e.parameters?.docs?.source}}};const x=["DeterministicFatal"];export{e as DeterministicFatal,x as __namedExportsOrder,w as default};
