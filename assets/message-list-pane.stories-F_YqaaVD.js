import{j as r}from"./iframe-CupnK-LR.js";import{M as n}from"./message-list-pane-DEV4gzAL.js";import"./preload-helper-PPVm8Dsz.js";import"./kept-results-BThoFW4X.js";import"./cn-9uPUWyqs.js";import"./keymap-rEjv02Vy.js";import"./kbd-zdqtwQ-E.js";import"./message-list-state-CjpfPX0X.js";import"./cloud-off-BNKGc_7E.js";import"./createLucideIcon-DFQQEYhr.js";import"./inbox-3JSwJdT_.js";import"./loader-circle-CY2Txv76.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./empty-Bz_4lrTG.js";import"./skeleton-DjjuJm1k.js";const{expect:i}=__STORYBOOK_MODULE_TEST__,q={title:"Mail/Mailbox",component:n,parameters:{layout:"centered"},decorators:[e=>r.jsx("div",{className:"h-screen w-96 overflow-hidden border border-border",children:r.jsx(e,{})})]},t={args:{isDesktop:!0,selectionBar:null,listBody:null,listState:"error",errorMessage:"Request timed out while loading this mailbox.",onRetry:()=>{},onReportError:()=>{}},play:async({canvasElement:e})=>{const o=e.querySelector("section footer");if(!o)throw new Error("The shortcuts are gone");await i(o.getBoundingClientRect().bottom).toBe(o.closest("section")?.getBoundingClientRect().bottom)}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    isDesktop: true,
    selectionBar: null,
    listBody: null,
    listState: "error",
    errorMessage: "Request timed out while loading this mailbox.",
    onRetry: () => undefined,
    onReportError: () => undefined
  },
  // The shortcuts stay at the bottom of the pane, whatever stands over them.
  play: async ({
    canvasElement
  }) => {
    const hints = canvasElement.querySelector("section footer");
    if (!hints) throw new Error("The shortcuts are gone");
    await expect(hints.getBoundingClientRect().bottom).toBe(hints.closest("section")?.getBoundingClientRect().bottom);
  }
}`,...t.parameters?.docs?.source},description:{story:`Fail-loud error state — the specific failure detail is surfaced under the
 headline (not a bare "something went wrong"), with a way back (Retry) and a
 place for the failure to go (Report a problem).`,...t.parameters?.docs?.description}}};const C=["ErrorState"];export{t as ErrorState,C as __namedExportsOrder,q as default};
