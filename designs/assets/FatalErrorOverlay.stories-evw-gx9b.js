import{F as o}from"./FatalErrorOverlay-BYukUjGx.js";import"./iframe-AD56Mv96.js";import"./preload-helper-PPVm8Dsz.js";import"./button-link-DI_7Fy9u.js";import"./cn-9uPUWyqs.js";import"./button-CQZoAGh1.js";import"./overlay-scope-BRJUvppS.js";import"./layout-breakpoints-BWoFgwen.js";import"./octagon-alert-CcKu3kfA.js";import"./createLucideIcon-B59oU-0Y.js";import"./bug-report-Cpj-U-AF.js";import"./client-error-beacon-7ByDG_p0.js";import"./app-info-CsR34Rhj.js";import"./network-error-DXb2C41y.js";import"./fatal-error-DteYaBGY.js";import"./api-DcCm-flr.js";const{expect:r,within:n}=__STORYBOOK_MODULE_TEST__,x={title:"App/Errors/FatalErrorOverlay",component:o,parameters:{layout:"fullscreen"}},i=a=>({error:new Error(a.message),message:"",correlationId:"a1b2c3d4-5678-90ab-cdef-1234567890ab",at:Date.UTC(2024,5,12,10,30),...a}),t={args:{fatal:i({message:"date value is not finite in DateTimeFormat format()",correlationId:"def45678-90ab-cdef-1234-567890abcdef"})},play:async({canvasElement:a})=>{const e=n(a);await r(e.getByRole("link",{name:"Go to inbox"})).toBeVisible(),await r(e.queryByRole("button",{name:"Retry"})).toBeNull()}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source}}};const F=["DeterministicFatal"];export{t as DeterministicFatal,F as __namedExportsOrder,x as default};
