import{j as r,r as S}from"./iframe-CupnK-LR.js";import{M as d}from"./message-report-panel-DV2FxT5q.js";import{S as l,a as u,f as g}from"./sync-warning-section-B2SuI3aH.js";import"./preload-helper-PPVm8Dsz.js";import"./copy-Ba9LZ-4t.js";import"./createLucideIcon-DFQQEYhr.js";import"./external-link-CD-F4t82.js";import"./button-link-D9aA2oKO.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-CKKTfPOi.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./pane-CLwQT48q.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./circle-check-rvWjilUb.js";import"./bug-DVBwx0nx.js";import"./badge-BS4pm0_1.js";const e=[{syncWarningId:"w-1",uid:51002,stage:"Body",state:"GaveUp",attempts:3,createdAt:Date.parse("2026-10-17T08:12:00Z"),folderLabel:"Inbox"},{syncWarningId:"w-2",uid:50874,stage:"Header",state:"Retrying",attempts:7,createdAt:Date.parse("2026-10-16T21:40:00Z"),folderLabel:"Receipts"}],[y,x]=e,R="https://github.com/remit-mail/reader/issues/new",cr={title:"Design System/Settings/Sync warnings",component:l,parameters:{layout:"padded"},args:{onReport:()=>{}},decorators:[o=>r.jsx("div",{className:"mx-auto max-w-2xl",children:r.jsx(o,{})})]},t={args:{entries:[],total:0}},n={args:{entries:e,total:e.length}},s={args:{entries:e,total:4812}},a={render:()=>r.jsx("ul",{className:"rounded-md border border-border bg-card",children:r.jsx(u,{entry:y,onReport:()=>{}})})},p={render:()=>r.jsx("ul",{className:"rounded-md border border-border bg-card",children:r.jsx(u,{entry:x,onReport:()=>{}})})},i={render:()=>{const[o,c]=S.useState(null);return r.jsxs(r.Fragment,{children:[r.jsx(l,{entries:e,total:e.length,onReport:c}),r.jsx(d,{report:o?g(o):null,issueUrl:R,onClose:()=>c(null),onCopy:()=>c(null)})]})}},m={render:()=>r.jsx(d,{report:g(y),issueUrl:R,onClose:()=>{},onCopy:()=>{}})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    entries: [],
    total: 0
  }
}`,...t.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    entries: syncWarningDemoEntries,
    total: syncWarningDemoEntries.length
  }
}`,...n.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    entries: syncWarningDemoEntries,
    total: 4_812
  }
}`,...s.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <ul className="rounded-md border border-border bg-card">
            <SyncWarningRow entry={gaveUp} onReport={() => {}} />
        </ul>
}`,...a.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <ul className="rounded-md border border-border bg-card">
            <SyncWarningRow entry={retrying} onReport={() => {}} />
        </ul>
}`,...p.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [open, setOpen] = useState<SyncWarningEntry | null>(null);
    return <>
                <SyncWarningSection entries={syncWarningDemoEntries} total={syncWarningDemoEntries.length} onReport={setOpen} />
                <MessageReportPanel report={open ? formatSyncWarningReport(open) : null} issueUrl={demoIssueUrl} onClose={() => setOpen(null)} onCopy={() => setOpen(null)} />
            </>;
  }
}`,...i.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <MessageReportPanel report={formatSyncWarningReport(gaveUp)} issueUrl={demoIssueUrl} onClose={() => {}} onCopy={() => {}} />
}`,...m.parameters?.docs?.source}}};const dr=["Empty","Mixed","OverCap","GaveUpRow","RetryingRow","ReportFlow","Report"];export{t as Empty,a as GaveUpRow,n as Mixed,s as OverCap,m as Report,i as ReportFlow,p as RetryingRow,dr as __namedExportsOrder,cr as default};
