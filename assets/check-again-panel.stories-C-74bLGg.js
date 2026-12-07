import{C as r}from"./check-again-panel-SEfPTN8f.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./button-BBLZgXZ0.js";import"./cn-IyxL_b2c.js";import"./progress-bar-B6SBygt5.js";import"./spam-copy-BxlYFJxk.js";const a=[{messageId:"m-1",subject:"Subject line",code:"RateLimited",retryable:!0},{messageId:"m-2",subject:"Subject line",code:"RateLimited",retryable:!0},{messageId:"m-3",subject:"Subject line",code:"DailyCap",retryable:!0},{messageId:"m-4",subject:"Subject line",code:"NotFound",retryable:!1}],t=()=>{},u={title:"Mail/Spam & rescue",component:r,parameters:{layout:"centered"}},e={args:{state:"PartialFailure",checked:31,total:35,failures:a,reportIssueHref:"https://github.com/remit-mail/reader/issues/new",onRetry:t,onClose:t}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    state: "PartialFailure",
    checked: 31,
    total: 35,
    failures: checkAgainFailuresFixture,
    reportIssueHref: "https://github.com/remit-mail/reader/issues/new",
    onRetry: noop,
    onClose: noop
  }
}`,...e.parameters?.docs?.source},description:{story:"Some messages failed; only the retryable ones go back.",...e.parameters?.docs?.description}}};const d=["PartialFailure"];export{e as PartialFailure,d as __namedExportsOrder,u as default};
