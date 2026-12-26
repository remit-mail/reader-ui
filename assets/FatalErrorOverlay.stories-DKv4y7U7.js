import{F as r}from"./FatalErrorOverlay-dopAK7LZ.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./button-link-D9aA2oKO.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./octagon-alert-C2oE7ED4.js";import"./createLucideIcon-DFQQEYhr.js";import"./bug-report-MAd13cWU.js";import"./session-CDRfs6rC.js";import"./network-error-DXb2C41y.js";import"./app-info-DRgg97cV.js";import"./fatal-error-Bg_crASQ.js";import"./api-DcCm-flr.js";const{expect:o,within:n}=__STORYBOOK_MODULE_TEST__,O={title:"Playground/Shipped/App/FatalErrorOverlay",component:r,parameters:{layout:"fullscreen"}},i=t=>({error:new Error(t.message),message:"",correlationId:"a1b2c3d4-5678-90ab-cdef-1234567890ab",at:Date.UTC(2024,5,12,10,30),...t}),a={args:{fatal:i({message:"date value is not finite in DateTimeFormat format()",correlationId:"def45678-90ab-cdef-1234-567890abcdef"})},play:async({canvasElement:t})=>{const e=n(t);await o(e.getByRole("link",{name:"Go to inbox"})).toBeVisible(),await o(e.queryByRole("button",{name:"Retry"})).toBeNull()}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source}}};const T=["DeterministicFatal"];export{a as DeterministicFatal,T as __namedExportsOrder,O as default};
