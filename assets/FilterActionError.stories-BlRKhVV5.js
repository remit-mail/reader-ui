import{j as i}from"./iframe-CupnK-LR.js";import{A as o}from"./api-DcCm-flr.js";import{F as a}from"./FilterActionError-Ce0EUmg3.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./error-classifier-FzcFreXd.js";import"./network-error-DXb2C41y.js";const C={title:"Playground/Shipped/Settings/Filters/FilterActionError",component:a,parameters:{layout:"padded"},decorators:[s=>i.jsx("div",{className:"mx-auto max-w-md",children:i.jsx(s,{})})],args:{onRetry:()=>{},reportHref:()=>"https://github.com/remit-mail/reader/issues/new"}},r={args:{title:"Couldn't turn the filter on",error:new o("This filter has no folder to move mail into yet. Wait for its folder to be created on the mail server, or pick a folder in the rule, then turn it on.",400)}},e={args:{title:"Couldn't turn the filter off",error:new o("The server did not answer.",503)}},t={args:{title:"Couldn't run Invoices over the inbox",error:new o("This filter is turned off or has expired. Turn it on to run it over the inbox.",400)}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source}}};const F=["RefusedWithoutFolder","ServerUnavailable","RunNowRefused"];export{r as RefusedWithoutFolder,t as RunNowRefused,e as ServerUnavailable,F as __namedExportsOrder,C as default};
