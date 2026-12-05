import{a as o}from"./FatalErrorOverlay-_2aNuJh7.js";import"./iframe-BA_n3tO2.js";import"./preload-helper-PPVm8Dsz.js";import"./overlay-scope-BoZcHhZA.js";import"./keymap-dispatch-DTaqnLKC.js";import"./bug-report-DOcZ9nUF.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./app-info-OFg2FO6R.js";import"./fatal-error-CvkLTItq.js";import"./api-f91tCyDc.js";import"./pwa-update-D9VZHS8J.js";import"./octagon-alert-C3zv1g_Q.js";import"./createLucideIcon-AWDdwIHk.js";const{expect:n,within:r}=__STORYBOOK_MODULE_TEST__,E={title:"Playground/Shipped/App/FatalErrorOverlay",component:o,parameters:{layout:"fullscreen"}},i=a=>({error:new Error(a.message),message:"",correlationId:"a1b2c3d4-5678-90ab-cdef-1234567890ab",at:Date.UTC(2024,5,12,10,30),...a}),e={args:{fatal:i({message:"date value is not finite in DateTimeFormat format()",correlationId:"def45678-90ab-cdef-1234-567890abcdef"})},play:async({canvasElement:a})=>{const t=r(a);await n(t.getByRole("link",{name:"Go to inbox"})).toBeVisible(),await n(t.queryByRole("button",{name:"Retry"})).toBeNull()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...e.parameters?.docs?.source}}};const _=["DeterministicFatal"];export{e as DeterministicFatal,_ as __namedExportsOrder,E as default};
