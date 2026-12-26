import{j as m}from"./iframe-CupnK-LR.js";import{L as p}from"./LabelsList-25mZuhUQ.js";import"./preload-helper-PPVm8Dsz.js";import"./label-chip-D8mFnXnb.js";import"./cn-9uPUWyqs.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./button-DpGhY1ZP.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./select-DvjMC_9U.js";import"./chevron-down-O21KVgeM.js";import"./createLucideIcon-DFQQEYhr.js";import"./check-DbeHJhw9.js";import"./chevron-up-BKWXEfJI.js";import"./visuallyHidden-BsIGJQ4u.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./isElementDisabled-CwHw_lZC.js";import"./useControlled-B6t5pF-q.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollEdges-P7OyAcRq.js";import"./clamp-DyuOe9kr.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./inertValue-C8JTnffY.js";import"./CompositeList-CKemDRWv.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./trash-PLN4anYc.js";const oe={title:"Playground/Shipped/Settings/Labels/LabelsList",component:p,parameters:{layout:"padded"},decorators:[r=>m.jsx("div",{className:"mx-auto max-w-md",children:m.jsx(r,{})})],args:{onRename:()=>{},onRecolor:()=>{},onDelete:()=>{}}},e=r=>({labelId:"lbl-1",accountConfigId:"acc-1",name:"Receipts",color:"Blue",createdAt:0,updatedAt:0,filterCount:0,folders:[],...r}),i=[e({labelId:"lbl-1",name:"Receipts",color:"Blue",filterCount:0}),e({labelId:"lbl-2",name:"Travel",color:"Green",filterCount:1}),e({labelId:"lbl-3",name:"Urgent",color:"Red",filterCount:3})],c=[...i,e({labelId:"lbl-4",name:"Newsletters",color:"Yellow",filterCount:2}),e({labelId:"lbl-5",name:"Work",color:"Purple",filterCount:0}),e({labelId:"lbl-6",name:"Family",color:"Teal",filterCount:0}),e({labelId:"lbl-7",name:"Finance",color:"Orange",filterCount:4}),e({labelId:"lbl-8",name:"Recruiting",color:"Gray",filterCount:1}),e({labelId:"lbl-9",name:"Quarterly compliance filings that need a second look",color:"Default",filterCount:1})],a={args:{labels:[]}},t={args:{labels:i}},o={name:"Few (dark)",parameters:{theme:"dark"},args:{labels:i}},s={args:{labels:c}},l={args:{labels:i},play:async({canvasElement:r})=>{r.querySelector('button[aria-label="Rename label Receipts"]')?.click()}},n={args:{labels:i,deletingLabelId:"lbl-2"}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    labels: []
  }
}`,...a.parameters?.docs?.source},description:{story:"No labels yet — the empty-state copy points at the create form below.",...a.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    labels: fewLabels
  }
}`,...t.parameters?.docs?.source},description:{story:"A few labels, each showing its filter-usage line.",...t.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "Few (dark)",
  parameters: {
    theme: "dark"
  },
  args: {
    labels: fewLabels
  }
}`,...o.parameters?.docs?.source},description:{story:"The same few labels, on the dark theme.",...o.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    labels: manyLabels
  }
}`,...s.parameters?.docs?.source},description:{story:"Many labels, including one with a long name that truncates in its chip.",...s.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    labels: fewLabels
  },
  play: async ({
    canvasElement
  }) => {
    const renameButton = canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Rename label Receipts"]');
    renameButton?.click();
  }
}`,...l.parameters?.docs?.source},description:{story:"Renaming inline: clicking a label's chip swaps it for a focused text input.\nDriven here rather than passed as a prop — `editingId` is internal state.",...l.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    labels: fewLabels,
    deletingLabelId: "lbl-2"
  }
}`,...n.parameters?.docs?.source},description:{story:"A delete in flight — the row's delete button disables.",...n.parameters?.docs?.description}}};const se=["Empty","Few","FewDark","Many","Renaming","Deleting"];export{n as Deleting,a as Empty,t as Few,o as FewDark,s as Many,l as Renaming,se as __namedExportsOrder,oe as default};
