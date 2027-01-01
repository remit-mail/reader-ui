import{j as a}from"./iframe-wrmODriB.js";import{F as i}from"./failure-alert-CNfo3E6S.js";import{B as c}from"./button-C3pL_-zL.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";const w={title:"Design System/Feedback/FailureAlert",component:i,parameters:{layout:"padded",docs:{description:{component:"A failure in the place it happened: a pane, a settings section, a form. The\npage-wide counterpart is `PageBanner`."}}},decorators:[n=>a.jsx("div",{className:"max-w-md",children:a.jsx(n,{})})],args:{title:"The daily limit was not saved",error:new Error("The server answered 500 Internal Server Error.")}},d="https://github.com/remit-mail/reader/issues/new",r={args:{onRetry:()=>{},reportHref:d}},o={...r,parameters:{theme:"dark"}},e={args:{error:void 0}},s={args:{onRetry:()=>{},onDismiss:()=>{},children:a.jsx(c,{size:"sm",variant:"secondary",children:"Fix the base URL"})}},t={args:{error:`ECONNREFUSED/${"0123456789".repeat(12)}`}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    onRetry: () => undefined,
    reportHref: REPORT_URL
  }
}`,...r.parameters?.docs?.source},description:{story:"A failure the reader can retry or report.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: {
    theme: "dark"
  }
}`,...o.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    error: undefined
  }
}`,...e.parameters?.docs?.source},description:{story:"A refusal that says it all in one sentence, with nothing to retry.",...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    onRetry: () => undefined,
    onDismiss: () => undefined,
    children: <Button size="sm" variant="secondary">
                Fix the base URL
            </Button>
  }
}`,...s.parameters?.docs?.source},description:{story:"A way out of its own beside Retry, and a close button.",...s.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    error: \`ECONNREFUSED/\${"0123456789".repeat(12)}\`
  }
}`,...t.parameters?.docs?.source},description:{story:"An error with no spaces to break at stays inside the box.",...t.parameters?.docs?.description}}};const S=["Default","Dark","TitleOnly","WithActionAndDismiss","LongUnbrokenError"];export{o as Dark,r as Default,t as LongUnbrokenError,e as TitleOnly,s as WithActionAndDismiss,S as __namedExportsOrder,w as default};
