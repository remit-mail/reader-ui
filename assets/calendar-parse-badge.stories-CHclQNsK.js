import{j as s}from"./iframe-CupnK-LR.js";import{C as o}from"./calendar-parse-badge-CS_hikP-.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./file-text-CH2L6TZi.js";import"./cn-9uPUWyqs.js";const l={title:"Design System/Calendar/Parse badge",component:o,parameters:{layout:"padded",docs:{description:{component:`Which rung of the ladder answered. The difference between a field the sender
stated and a reading of their prose decides how hard the reader has to check,
so the badge says which one it was.`}}}},d=["ics","markup","pattern"],e={render:()=>s.jsx("div",{className:"flex flex-col items-start gap-3",children:d.map(t=>s.jsx(o,{method:t},t))})},r={args:{method:"ics"}},a={args:{method:"pattern"}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex flex-col items-start gap-3">
            {methods.map(method => <CalendarParseBadge key={method} method={method} />)}
        </div>
}`,...e.parameters?.docs?.source},description:{story:"The whole ladder at once.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    method: "ics"
  }
}`,...r.parameters?.docs?.source},description:{story:"An attached invitation: the sender's own fields, copied.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    method: "pattern"
  }
}`,...a.parameters?.docs?.source},description:{story:"A reading of the prose, which is the rung that can be wrong.",...a.parameters?.docs?.description}}};const g=["EveryRung","AttachedInvitation","ReadFromTheWords"];export{r as AttachedInvitation,e as EveryRung,a as ReadFromTheWords,g as __namedExportsOrder,l as default};
