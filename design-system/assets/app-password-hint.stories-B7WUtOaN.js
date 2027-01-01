import{j as s}from"./iframe-wrmODriB.js";import"./preload-helper-PPVm8Dsz.js";function n({url:o}){return s.jsxs("p",{className:"text-xs text-faint",children:["Stored encrypted, used only to connect to your mail server."," ",o?s.jsx("a",{href:o,target:"_blank",rel:"noopener noreferrer",className:"text-primary underline",children:"How to create an app password"}):s.jsx("span",{children:"Check your provider's help for app password instructions."})]})}n.__docgenInfo={description:"",methods:[],displayName:"AppPasswordHint",props:{url:{required:!1,tsType:{name:"string"},description:"Resolved provider deep link; omit for the generic fallback."}}};const p={title:"Design System/Onboarding/AppPasswordHint",component:n,parameters:{layout:"padded"}},r={args:{url:"https://support.apple.com/en-us/102654"}},e={args:{}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    url: "https://support.apple.com/en-us/102654"
  }
}`,...r.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {}
}`,...e.parameters?.docs?.source}}};const d=["KnownProvider","UnknownProvider"];export{r as KnownProvider,e as UnknownProvider,d as __namedExportsOrder,p as default};
