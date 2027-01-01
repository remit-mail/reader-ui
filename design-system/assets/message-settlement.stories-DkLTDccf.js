import{j as e}from"./iframe-wrmODriB.js";import{M as n,a as s}from"./message-settlement-CVrvNF00.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./badge-BQFo9QPS.js";import"./cloud-off-X50Nc-GB.js";const j={title:"Design System/Mail/MessageSettlement",parameters:{layout:"padded"}},o="https://github.com/remit-mail/reader/issues/new?title=This+message+was+not+deleted",t={render:()=>e.jsxs("div",{className:"flex w-xl flex-col gap-3",children:[e.jsx(s,{settlement:"delete_failed",onRetry:()=>{},reportHref:o}),e.jsx(s,{settlement:"delete_failed",onRetry:()=>{},retryPending:!0,reportHref:o}),e.jsx(s,{settlement:"move_failed",action:e.jsx("button",{type:"button",className:"font-medium text-primary",children:"Move again"}),reportHref:o})]})},r={name:"Notice (dark)",parameters:{theme:"dark"},render:()=>e.jsx("div",{className:"flex w-xl flex-col gap-3",children:e.jsx(s,{settlement:"delete_failed",onRetry:()=>{},reportHref:o})})},a={render:()=>e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(n,{settlement:"delete_failed"}),e.jsx(n,{settlement:"move_failed"})]})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex w-xl flex-col gap-3">
            <MessageSettlementNotice settlement="delete_failed" onRetry={() => undefined} reportHref={reportHref} />
            <MessageSettlementNotice settlement="delete_failed" onRetry={() => undefined} retryPending reportHref={reportHref} />
            <MessageSettlementNotice settlement="move_failed" action={<button type="button" className="font-medium text-primary">
                        Move again
                    </button>} reportHref={reportHref} />
        </div>
}`,...t.parameters?.docs?.source},description:{story:`A mutation Remit gave up on (issue #1002), named by the row itself (#1229).

A delete gets a real Retry, not a report-only dead end: giving up puts
\`status\` back to \`active\`, so the ordinary delete endpoint accepts the row
and re-drives it. A move cannot retry that way — the destination the give-up
discarded is recorded nowhere — so its way out is the same folder picker
every other move goes through, passed in as \`action\`. Naming the wrong one
is the defect this replaces: a move that handed back rendered the delete
copy, under a button that deleted the message.`,...t.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Notice (dark)",
  parameters: {
    theme: "dark"
  },
  render: () => <div className="flex w-xl flex-col gap-3">
            <MessageSettlementNotice settlement="delete_failed" onRetry={() => undefined} reportHref={reportHref} />
        </div>
}`,...r.parameters?.docs?.source},description:{story:"The same notice on the dark theme.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex items-center gap-2">
            <MessageSettlementBadge settlement="delete_failed" />
            <MessageSettlementBadge settlement="move_failed" />
        </div>
}`,...a.parameters?.docs?.source},description:{story:"The list-row chip, which carries the label alone — a row may nest no action.",...a.parameters?.docs?.description}}};const b=["Notice","NoticeDark","Badge"];export{a as Badge,t as Notice,r as NoticeDark,b as __namedExportsOrder,j as default};
