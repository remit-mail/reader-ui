import{j as r}from"./iframe-AD56Mv96.js";import{M as n}from"./message-list-pane-Dcppa725.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./kbd-DoafJKKe.js";import"./message-list-state--VCyqmZP.js";import"./createLucideIcon-B59oU-0Y.js";import"./inbox-Dx3gu1YJ.js";import"./loader-circle-Dq9IqyMI.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./empty-Bqh69nJE.js";import"./skeleton-C6LgtQXN.js";const{expect:s}=__STORYBOOK_MODULE_TEST__,S={title:"Mail/Mailbox",component:n,parameters:{layout:"centered"},decorators:[t=>r.jsx("div",{className:"h-screen w-96 overflow-hidden border border-border",children:r.jsx(t,{})})]},e={args:{isDesktop:!0,selectionBar:null,listBody:null,listState:"error",errorMessage:"Request timed out while loading this mailbox.",onRetry:()=>{},onReportError:()=>{}},play:async({canvasElement:t})=>{const o=t.querySelector("section footer");if(!o)throw new Error("The shortcuts are gone");await s(o.getBoundingClientRect().bottom).toBe(o.closest("section")?.getBoundingClientRect().bottom)}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...e.parameters?.docs?.source},description:{story:`Fail-loud error state — the specific failure detail is surfaced under the
 headline (not a bare "something went wrong"), with a way back (Retry) and a
 place for the failure to go (Report a problem).`,...e.parameters?.docs?.description}}};const v=["ErrorState"];export{e as ErrorState,v as __namedExportsOrder,S as default};
