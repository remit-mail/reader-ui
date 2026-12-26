import{A as s}from"./address-display-CqbdqAhL.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-O21KVgeM.js";import"./createLucideIcon-DFQQEYhr.js";import"./chevron-right-oASp2gMu.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const A={title:"Design System/Mail/AddressList",component:s,parameters:{layout:"padded"}},e=(m,n)=>({displayName:m,normalizedEmail:n}),a={args:{label:"To",addresses:[e("Ada Lovelace","ada@example.com")]}},r={args:{label:"To",addresses:[e("Grace Tollmere","grace@example.com"),e("Alan Turing","alan@example.com")]}},o={name:"Many recipients (expandable)",args:{label:"To",addresses:[e("Grace Tollmere","grace@example.com"),e("Alan Turing","alan@example.com"),e("Katherine Johnson","katherine@example.com"),e("Dorothy Vaughan","dorothy@example.com"),e("Mary Jackson","mary@example.com"),{normalizedEmail:"no-name@example.com"}]}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    label: "To",
    addresses: [named("Ada Lovelace", "ada@example.com")]
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    label: "To",
    addresses: [named("Grace Tollmere", "grace@example.com"), named("Alan Turing", "alan@example.com")]
  }
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "Many recipients (expandable)",
  args: {
    label: "To",
    addresses: [named("Grace Tollmere", "grace@example.com"), named("Alan Turing", "alan@example.com"), named("Katherine Johnson", "katherine@example.com"), named("Dorothy Vaughan", "dorothy@example.com"), named("Mary Jackson", "mary@example.com"), {
      normalizedEmail: "no-name@example.com"
    }]
  }
}`,...o.parameters?.docs?.source}}};const b=["OneRecipient","FewRecipients","ManyRecipientsCollapsed"];export{r as FewRecipients,o as ManyRecipientsCollapsed,a as OneRecipient,b as __namedExportsOrder,A as default};
