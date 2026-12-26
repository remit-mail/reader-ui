import{C as s}from"./confirm-prompt-Dk0pwYgk.js";import{d as i}from"./label-delete-copy-PBEA3Y6d.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-CKKTfPOi.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";const M={title:"Playground/Shipped/Settings/Labels/Delete confirmation",component:s,parameters:{layout:"fullscreen",docs:{description:{component:"The cascade-aware label delete confirmation (issue #26, #335) — the generic\n`ConfirmPrompt` driven by `deleteLabelConfirmCopy`'s computed title and\ndescription, exactly as `AccountLabels` in the labels settings route wires\nit. No dedicated component exists for this; reusing `ConfirmPrompt` is the\napproved surface, not a placeholder for one."}}}},e={args:{isOpen:!0,...i("Receipts",0),confirmLabel:"Delete label",destructive:!0,onConfirm:()=>{},onCancel:()=>{}}},r={args:{isOpen:!0,...i("Receipts",1),confirmLabel:"Delete label",destructive:!0,onConfirm:()=>{},onCancel:()=>{}}},t={args:{isOpen:!0,...i("Receipts",5),confirmLabel:"Delete label",destructive:!0,onConfirm:()=>{},onCancel:()=>{}}},n={name:"Several Filters (dark)",parameters:{theme:"dark"},args:{isOpen:!0,...i("Receipts",5),confirmLabel:"Delete label",destructive:!0,onConfirm:()=>{},onCancel:()=>{}}},o={args:{isOpen:!0,...i("Receipts",5),confirmLabel:"Delete label",destructive:!0,isBusy:!0,onConfirm:()=>{},onCancel:()=>{}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    isOpen: true,
    ...deleteLabelConfirmCopy("Receipts", 0),
    confirmLabel: "Delete label",
    destructive: true,
    onConfirm: () => undefined,
    onCancel: () => undefined
  }
}`,...e.parameters?.docs?.source},description:{story:"Nothing references the label — no blast-radius line under the title.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    isOpen: true,
    ...deleteLabelConfirmCopy("Receipts", 1),
    confirmLabel: "Delete label",
    destructive: true,
    onConfirm: () => undefined,
    onCancel: () => undefined
  }
}`,...r.parameters?.docs?.source},description:{story:"Exactly one filter applies the label — singular wording.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    isOpen: true,
    ...deleteLabelConfirmCopy("Receipts", 5),
    confirmLabel: "Delete label",
    destructive: true,
    onConfirm: () => undefined,
    onCancel: () => undefined
  }
}`,...t.parameters?.docs?.source},description:{story:"Several filters apply the label — the cascade warning names the count.",...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "Several Filters (dark)",
  parameters: {
    theme: "dark"
  },
  args: {
    isOpen: true,
    ...deleteLabelConfirmCopy("Receipts", 5),
    confirmLabel: "Delete label",
    destructive: true,
    onConfirm: () => undefined,
    onCancel: () => undefined
  }
}`,...n.parameters?.docs?.source},description:{story:"Several filters, on the dark theme.",...n.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    isOpen: true,
    ...deleteLabelConfirmCopy("Receipts", 5),
    confirmLabel: "Delete label",
    destructive: true,
    isBusy: true,
    onConfirm: () => undefined,
    onCancel: () => undefined
  }
}`,...o.parameters?.docs?.source},description:{story:`The delete is in flight — confirm disables rather than allowing a second
 concurrent delete.`,...o.parameters?.docs?.description}}};const Q=["Unused","OneFilter","SeveralFilters","SeveralFiltersDark","Busy"];export{o as Busy,r as OneFilter,t as SeveralFilters,n as SeveralFiltersDark,e as Unused,Q as __namedExportsOrder,M as default};
