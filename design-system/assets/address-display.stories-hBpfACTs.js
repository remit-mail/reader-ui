import{r as g,j as e}from"./iframe-wrmODriB.js";import{B as u}from"./button-C3pL_-zL.js";import{C as h}from"./chevron-down-i4Ub_Zzh.js";import{C as y}from"./chevron-right-CpQ_qf9R.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./createLucideIcon-r-G-k1tZ.js";const c=({address:a})=>a.displayName?e.jsxs("span",{children:[e.jsx("span",{className:"text-foreground",children:a.displayName}),e.jsxs("span",{className:"text-muted-foreground",children:[" ","<",a.normalizedEmail,">"]})]}):e.jsx("span",{className:"text-foreground",children:a.normalizedEmail}),d=({label:a,addresses:s})=>{const[m,p]=g.useState(!1);if(s.length===0)return null;const x=s.length>3;return e.jsxs("div",{className:"flex gap-2 text-dense",children:[e.jsxs("span",{className:"text-muted-foreground shrink-0 w-12",children:[a,":"]}),e.jsx("div",{className:"flex-1 min-w-0",children:m?e.jsx("div",{className:"flex flex-wrap gap-1",children:s.map((n,o)=>e.jsxs("span",{children:[e.jsx(c,{address:n}),o<s.length-1&&", "]},o))}):e.jsx("div",{className:"truncate",children:s.map((n,o)=>e.jsxs("span",{children:[e.jsx(c,{address:n}),o<s.length-1&&", "]},o))})}),x&&e.jsx(u,{variant:"ghost",size:"icon-xs",onClick:n=>{n.stopPropagation(),p(!m)},className:"size-4 text-muted-foreground","aria-label":m?"Collapse":"Expand",children:m?e.jsx(h,{className:"size-4"}):e.jsx(y,{className:"size-4"})})]})};d.__docgenInfo={description:"",methods:[],displayName:"AddressList",props:{label:{required:!0,tsType:{name:"string"},description:""},addresses:{required:!0,tsType:{name:"Array",elements:[{name:"EnvelopeAddress"}],raw:"EnvelopeAddress[]"},description:""}}};const R={title:"Design System/Mail/AddressList",component:d,parameters:{layout:"padded"}},r=(a,s)=>({displayName:a,normalizedEmail:s}),l={args:{label:"To",addresses:[r("Ada Lovelace","ada@example.com")]}},t={args:{label:"To",addresses:[r("Grace Tollmere","grace@example.com"),r("Alan Turing","alan@example.com")]}},i={name:"Many recipients (expandable)",args:{label:"To",addresses:[r("Grace Tollmere","grace@example.com"),r("Alan Turing","alan@example.com"),r("Katherine Johnson","katherine@example.com"),r("Dorothy Vaughan","dorothy@example.com"),r("Mary Jackson","mary@example.com"),{normalizedEmail:"no-name@example.com"}]}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    label: "To",
    addresses: [named("Ada Lovelace", "ada@example.com")]
  }
}`,...l.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    label: "To",
    addresses: [named("Grace Tollmere", "grace@example.com"), named("Alan Turing", "alan@example.com")]
  }
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "Many recipients (expandable)",
  args: {
    label: "To",
    addresses: [named("Grace Tollmere", "grace@example.com"), named("Alan Turing", "alan@example.com"), named("Katherine Johnson", "katherine@example.com"), named("Dorothy Vaughan", "dorothy@example.com"), named("Mary Jackson", "mary@example.com"), {
      normalizedEmail: "no-name@example.com"
    }]
  }
}`,...i.parameters?.docs?.source}}};const w=["OneRecipient","FewRecipients","ManyRecipientsCollapsed"];export{t as FewRecipients,i as ManyRecipientsCollapsed,l as OneRecipient,w as __namedExportsOrder,R as default};
