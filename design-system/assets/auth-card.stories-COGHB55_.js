import{j as r}from"./iframe-wrmODriB.js";import{A as a}from"./auth-card-CVNz3YiZ.js";import{A as t}from"./auth-footer-CSi7r0G4.js";import{A as d}from"./auth-hero-CngF5gvc.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";const h={title:"Design System/Auth/AuthCard",component:a,parameters:{layout:"fullscreen"}},o=()=>r.jsxs("div",{className:"rounded-md border border-border bg-card p-7 shadow-lg",children:[r.jsxs("div",{className:"space-y-4",children:[r.jsxs("div",{className:"space-y-1.5",children:[r.jsx("span",{className:"block text-dense font-medium text-foreground",children:"Email"}),r.jsx("div",{className:"h-9 rounded-md border border-border bg-card"})]}),r.jsxs("div",{className:"space-y-1.5",children:[r.jsx("span",{className:"block text-dense font-medium text-foreground",children:"Password"}),r.jsx("div",{className:"h-9 rounded-md border border-border bg-card"})]}),r.jsx("div",{className:"h-9 rounded-md bg-primary"})]}),r.jsx(t,{})]}),e={parameters:{theme:"dark"},render:()=>r.jsxs(a,{children:[r.jsx(d,{}),r.jsx(o,{})]})},s={parameters:{theme:"light"},render:()=>r.jsxs(a,{children:[r.jsx(d,{}),r.jsx(o,{})]})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  parameters: {
    theme: "dark"
  },
  render: () => <AuthCard>
            <AuthHero />
            <SampleForm />
        </AuthCard>
}`,...e.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  parameters: {
    theme: "light"
  },
  render: () => <AuthCard>
            <AuthHero />
            <SampleForm />
        </AuthCard>
}`,...s.parameters?.docs?.source}}};const u=["Dark","Light"];export{e as Dark,s as Light,u as __namedExportsOrder,h as default};
