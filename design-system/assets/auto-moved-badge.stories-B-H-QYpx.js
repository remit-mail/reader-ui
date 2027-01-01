import{j as e}from"./iframe-wrmODriB.js";import{c as f}from"./cn-9uPUWyqs.js";import{B as g}from"./badge-BQFo9QPS.js";import{U as b}from"./undo-2-CTDNArvQ.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./createLucideIcon-r-G-k1tZ.js";function t({label:c,onUndo:l,undoLabel:p="Undo",filtersHref:m,className:u}){return e.jsxs(g,{variant:"info-light",className:f("h-auto max-w-full shrink flex-wrap justify-start whitespace-normal",u),children:[e.jsx(b,{"aria-hidden":!0}),e.jsx("span",{children:c}),l&&e.jsx("button",{type:"button",onClick:d=>{d.stopPropagation(),l()},className:"font-semibold underline decoration-dotted underline-offset-2 hover:decoration-solid",children:p}),m&&e.jsx("a",{href:m,onClick:d=>{d.stopPropagation()},className:"font-semibold underline decoration-dotted underline-offset-2 hover:decoration-solid",children:"Manage filter"})]})}t.__docgenInfo={description:`Indicator that Remit auto-moved this message, with an optional inline
one-click undo and, for a standing-filter move, a link to the filter in
Settings. Sized for a message header, not a list row. Purely presentational —
the label text, whether the move is still in effect (so the badge should
render at all), and whether a filter link applies are the caller's
responsibility; this component has no notion of placement/mailbox state.`,methods:[],displayName:"AutoMovedBadge",props:{label:{required:!0,tsType:{name:"string"},description:'Plain-language description, e.g. "Moved from Junk by Remit".'},onUndo:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:`Present only when undo is available for this message. Omit to render the
indicator without an action (e.g. the target folder can't be resolved).`},undoLabel:{required:!1,tsType:{name:"string"},description:"",defaultValue:{value:'"Undo"',computed:!1}},filtersHref:{required:!1,tsType:{name:"string"},description:`Settings › Filters link, present only for a standing-filter move: undo
returns the message but never disables the filter, so the badge offers a
way to reach the filter that keeps moving mail. Omit for a classifier move.`},className:{required:!1,tsType:{name:"string"},description:""}}};const S={title:"Design System/Mail/AutoMovedBadge",component:t,parameters:{layout:"centered"}},r={args:{label:"Moved from Junk by Remit",onUndo:()=>alert("Undo")}},n={args:{label:"Moved from Inbox by Remit",onUndo:()=>alert("Undo")}},a={args:{label:"Moved from Junk by Remit"}},s={args:{label:"Moved from Inbox by Remit",onUndo:()=>alert("Undo"),filtersHref:"/settings/filters"}},o={args:{label:"Reported as spam",onUndo:()=>alert("Undo")}},i={render:()=>e.jsxs("div",{className:"flex flex-col items-start gap-3",children:[e.jsx(t,{label:"Moved from Junk by Remit"}),e.jsx(t,{label:"Moved from Junk by Remit",onUndo:()=>{}}),e.jsx(t,{label:"Moved from Inbox by Remit",onUndo:()=>{},filtersHref:"/settings/filters"})]})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Moved from Junk by Remit",
    onUndo: () => alert("Undo")
  }
}`,...r.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Moved from Inbox by Remit",
    onUndo: () => alert("Undo")
  }
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Moved from Junk by Remit"
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Moved from Inbox by Remit",
    onUndo: () => alert("Undo"),
    filtersHref: "/settings/filters"
  }
}`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Reported as spam",
    onUndo: () => alert("Undo")
  }
}`,...o.parameters?.docs?.source},description:{story:`A user-reported spam message (issue #648). Independent of the classifier/
filter-move shapes above: the badge follows the message wherever it now
lives, including a report that never moved the message at all (it was
already in Junk).`,...o.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex flex-col items-start gap-3">
            <AutoMovedBadge label="Moved from Junk by Remit" />
            <AutoMovedBadge label="Moved from Junk by Remit" onUndo={() => undefined} />
            <AutoMovedBadge label="Moved from Inbox by Remit" onUndo={() => undefined} filtersHref="/settings/filters" />
        </div>
}`,...i.parameters?.docs?.source}}};const w=["WithUndo","MovedToJunk","WithoutUndoAction","FilterMoveWithManageLink","ReportedAsSpam","SideBySide"];export{s as FilterMoveWithManageLink,n as MovedToJunk,o as ReportedAsSpam,i as SideBySide,r as WithUndo,a as WithoutUndoAction,w as __namedExportsOrder,S as default};
