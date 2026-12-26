import{j as a}from"./iframe-CupnK-LR.js";import{d as i,a as p}from"./self-update-sRZdiOBg.js";import{S as d,a as m}from"./self-update-progress-overlay-D6XSF5AH.js";import"./preload-helper-PPVm8Dsz.js";import"./check-DbeHJhw9.js";import"./createLucideIcon-DFQQEYhr.js";import"./loader-circle-CY2Txv76.js";import"./octagon-alert-C2oE7ED4.js";import"./cn-9uPUWyqs.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./DialogTitle-BkIqNdg-.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./DialogRoot-CwcdkncA.js";import"./composite-f_NqReR6.js";const I={title:"Design System/Settings/Self-update restart",component:d,parameters:{layout:"fullscreen"},args:{target:i.version},decorators:[c=>a.jsxs("div",{className:"h-dvh w-full bg-background p-6",children:[a.jsx("p",{className:"text-dense text-faint",children:"Settings sits here. The overlay is fixed to the window, so this stays covered and out of tab order."}),a.jsx(c,{})]})]},e={args:{phase:"preparing",elapsedSeconds:6}},r={args:{phase:"restarting",elapsedSeconds:24}},s={args:{phase:"reconnecting",elapsedSeconds:48}},o={args:{phase:"reconnecting",elapsedSeconds:200}},t={args:{phase:"reconnecting",elapsedSeconds:300}},n={render:()=>a.jsx(m,{attemptedVersion:i.version,previousVersion:"0.9.3",elapsedSeconds:420,logsCommand:p,onRetryConnection:()=>{}})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    phase: "preparing",
    elapsedSeconds: 6
  }
}`,...e.parameters?.docs?.source},description:{story:`The new version is being put in place; the running server has not gone away
yet.`,...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    phase: "restarting",
    elapsedSeconds: 24
  }
}`,...r.parameters?.docs?.source},description:{story:"The server is going down. From here the page has nothing to talk to.",...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    phase: "reconnecting",
    elapsedSeconds: 48
  }
}`,...s.parameters?.docs?.source},description:{story:`Polling for a server that is not answering yet. This is the normal middle of
an update, so it reads as waiting, not as failure.`,...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    phase: "reconnecting",
    elapsedSeconds: 200
  }
}`,...o.parameters?.docs?.source},description:{story:`Past the point where "about a minute" is still true. The copy stops making
that promise rather than repeating it.`,...o.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    phase: "reconnecting",
    elapsedSeconds: 300
  }
}`,...t.parameters?.docs?.source},description:{story:`Long silence. The copy still describes only what the client can observe —
how long it has been quiet — and never what the server is doing about it.`,...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <SelfUpdateUnreachableScreen attemptedVersion={demoRelease.version} previousVersion="0.9.3" elapsedSeconds={420} logsCommand={demoLogsCommand} onRetryConnection={() => {}} />
}`,...n.parameters?.docs?.source},description:{story:`The server never came back. The client cannot see the rollback from here, so
it says what it knows and points at the machine that can answer.`,...n.parameters?.docs?.description}}};const J=["Preparing","Restarting","Reconnecting","ReconnectingTakingLong","ReconnectingStillSilent","NeverCameBack"];export{n as NeverCameBack,e as Preparing,s as Reconnecting,t as ReconnectingStillSilent,o as ReconnectingTakingLong,r as Restarting,J as __namedExportsOrder,I as default};
