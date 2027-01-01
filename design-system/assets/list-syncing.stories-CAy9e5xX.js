import{j as e}from"./iframe-wrmODriB.js";import{E as i,a as o,b as c,c as l,d}from"./empty-DISn1LlA.js";import{L as m}from"./loader-circle-ml-O-Y8j.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./createLucideIcon-r-G-k1tZ.js";function a({sync:s}){return e.jsx(i,{className:"h-full",role:"status","aria-live":"polite",children:e.jsxs(o,{children:[e.jsx(c,{variant:"icon",children:e.jsx(m,{className:"animate-spin","aria-hidden":"true"})}),e.jsx(l,{children:"Still syncing your mail"}),e.jsx(d,{children:p(s)})]})})}function p({synced:s,total:n}){return n>0?`${s.toLocaleString()} of ${n.toLocaleString()} messages downloaded. This list fills in as they arrive.`:"Downloading your messages. This list fills in as they arrive."}a.__docgenInfo={description:`An empty list whose accounts are still syncing. The plain empty state says
there is no mail, which during the first sync is a false statement about the
user's mail (#452).`,methods:[],displayName:"ListSyncing",props:{sync:{required:!0,tsType:{name:"ListSyncProgress"},description:""}}};const y=s=>e.jsx("div",{className:"h-screen w-full bg-card",children:e.jsx("div",{className:"h-full max-w-md border-r border-border",children:e.jsx(s,{})})}),b={title:"Design System/Mail/ListSyncing",component:a,parameters:{layout:"fullscreen"},decorators:[y]},t={args:{sync:{synced:812,total:4210}}},r={args:{sync:{synced:0,total:0}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    sync: {
      synced: 812,
      total: 4210
    }
  }
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    sync: {
      synced: 0,
      total: 0
    }
  }
}`,...r.parameters?.docs?.source},description:{story:"The first seconds, before the server has counted the mailbox.",...r.parameters?.docs?.description}}};const E=["Counted","NotCountedYet"];export{t as Counted,r as NotCountedYet,E as __namedExportsOrder,b as default};
