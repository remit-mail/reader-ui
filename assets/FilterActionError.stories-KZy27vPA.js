import{j as i}from"./iframe-BA_n3tO2.js";import{A as o}from"./api-f91tCyDc.js";import{F as a}from"./FilterActionError-BAUk-jin.js";import"./preload-helper-PPVm8Dsz.js";import"./app-info-OFg2FO6R.js";import"./pwa-update-D9VZHS8J.js";import"./ErrorState-DSKvKD0W.js";import"./circle-alert-DdEXuE_m.js";import"./createLucideIcon-AWDdwIHk.js";import"./error-classifier-7w12ua3W.js";const x={title:"Playground/Shipped/Settings/Filters/FilterActionError",component:a,parameters:{layout:"padded"},decorators:[s=>i.jsx("div",{className:"mx-auto max-w-md",children:i.jsx(s,{})})],args:{onRetry:()=>{},reportHref:()=>"https://github.com/remit-mail/reader/issues/new"}},r={args:{title:"Couldn't turn the filter on",error:new o("This filter has no folder to move mail into yet. Wait for its folder to be created on the mail server, or pick a folder in the rule, then turn it on.",400)}},e={args:{title:"Couldn't turn the filter off",error:new o("The server did not answer.",503)}},t={args:{title:"Couldn't run Invoices over the inbox",error:new o("This filter is turned off or has expired. Turn it on to run it over the inbox.",400)}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    title: "Couldn't turn the filter on",
    error: new ApiError("This filter has no folder to move mail into yet. Wait for its folder to be created on the mail server, or pick a folder in the rule, then turn it on.", 400)
  }
}`,...r.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    title: "Couldn't turn the filter off",
    error: new ApiError("The server did not answer.", 503)
  }
}`,...e.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    title: "Couldn't run Invoices over the inbox",
    error: new ApiError("This filter is turned off or has expired. Turn it on to run it over the inbox.", 400)
  }
}`,...t.parameters?.docs?.source}}};const g=["RefusedWithoutFolder","ServerUnavailable","RunNowRefused"];export{r as RefusedWithoutFolder,t as RunNowRefused,e as ServerUnavailable,g as __namedExportsOrder,x as default};
