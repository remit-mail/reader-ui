import{j as p}from"./iframe-CupnK-LR.js";import{S as c}from"./search-results-DKSRwf30.js";import{B as d}from"./button-DpGhY1ZP.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-O21KVgeM.js";import"./createLucideIcon-DFQQEYhr.js";import"./clock-dlK01FE0.js";import"./funnel-C-3lvMgl.js";import"./cn-9uPUWyqs.js";import"./blocked-reason-DhapV0vJ.js";import"./kept-results-BThoFW4X.js";import"./message-list-state-CjpfPX0X.js";import"./cloud-off-BNKGc_7E.js";import"./inbox-3JSwJdT_.js";import"./loader-circle-CY2Txv76.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./index-BFE4cMjq.js";import"./empty-Bz_4lrTG.js";import"./skeleton-DjjuJm1k.js";import"./message-row-DagY3tIA.js";import"./category-presentation-BH8V4nx6.js";import"./check-DbeHJhw9.js";import"./paperclip-DBKEoxQ8.js";import"./shield-alert-BFeROg7C.js";import"./star-oWyN1JBF.js";import"./folder-role-BoP6c2Q2.js";import"./archive-D-ophUrp.js";import"./file-text-CH2L6TZi.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./trash-PLN4anYc.js";import"./folder-tree-lS__Eg2V.js";import"./label-chip-D8mFnXnb.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BS4pm0_1.js";import"./useRenderElement-B_Ug7toX.js";import"./message-settlement-CmiWZave.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./spam-row-marker-Dqevu4Ll.js";import"./search-token-chip-QF92fE7R.js";import"./spam-results-offer-CCubvWZu.js";import"./useButton-DZEnqrMk.js";const{expect:n}=__STORYBOOK_MODULE_TEST__,ce={title:"Design System/Mail/SearchResults",component:c,args:{value:"invoice",onSelectResult:()=>{},sections:[{id:"top",label:"Top matches",results:[{id:"r1",sender:"Billing",subject:"Invoice #1042",snippet:"Your invoice for September is ready.",date:"9:42"}]}]}},m=p.jsx(d,{variant:"ghost",size:"sm",children:"Load more"}),t={args:{footer:m}},e={args:{sections:[],footer:m}},s={args:{sections:[],onClearFilter:()=>{}}},i={args:{loading:!0}},r={args:{failure:{message:"The server is not answering",onRetry:()=>{}}},play:async({canvas:a})=>{await n(a.getByText("Couldn't load messages")).toBeVisible(),await n(a.queryByText("Top matches")).toBeNull()}},o={args:{value:"invoices",resultsFor:"invoice",makeFilter:{onClick:()=>{},searching:!0}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    footer
  }
}`,...t.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    sections: [],
    footer
  }
}`,...e.parameters?.docs?.source},description:{story:"A page can hold no match while a later one does.",...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    sections: [],
    onClearFilter: () => undefined
  }
}`,...s.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    loading: true
  }
}`,...i.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    failure: {
      message: "The server is not answering",
      onRetry: () => {}
    }
  },
  play: async ({
    canvas
  }) => {
    await expect(canvas.getByText("Couldn't load messages")).toBeVisible();
    await expect(canvas.queryByText("Top matches")).toBeNull();
  }
}`,...r.parameters?.docs?.source},description:{story:"A failed refresh hides the matches it still has, as the list does.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    value: "invoices",
    resultsFor: "invoice",
    makeFilter: {
      onClick: () => undefined,
      searching: true
    }
  }
}`,...o.parameters?.docs?.source},description:{story:"The search has changed, and these matches still answer the one before.",...o.parameters?.docs?.description}}};const de=["WithFooter","NothingOnThisPage","NothingUnderAFilter","Loading","Failed","Searching"];export{r as Failed,i as Loading,e as NothingOnThisPage,s as NothingUnderAFilter,o as Searching,t as WithFooter,de as __namedExportsOrder,ce as default};
