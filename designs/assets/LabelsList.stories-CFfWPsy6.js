import{j as c}from"./iframe-AD56Mv96.js";import{L as m}from"./LabelsList-doV817XN.js";import"./preload-helper-PPVm8Dsz.js";import"./label-chip-CUzwFYmY.js";import"./cn-9uPUWyqs.js";import"./label-color-F84bjOiV.js";import"./badge-C298_RRD.js";import"./button-CQZoAGh1.js";import"./input-DF_Z54Qk.js";import"./useTimeout-yBjmUrok.js";import"./useLabelableId-CWQraR-Z.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./useValueChanged-DtAD1_3y.js";import"./select-Dte8XZFl.js";import"./chevron-down-TJalW0cz.js";import"./createLucideIcon-B59oU-0Y.js";import"./check-DNgOmhZJ.js";import"./visuallyHidden-BI2aS7uD.js";import"./ItemIndicator-CAYfonMY.js";import"./FloatingRootStore-DovCMPBO.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useScrollLock-CWDnd4AD.js";import"./clamp-DyuOe9kr.js";import"./usePositioner-CPTzMfe3.js";import"./ToolbarRootContext-BOZ0Tk6v.js";import"./composite-D-OLORHE.js";import"./trash-CRfAZrR2.js";const P={title:"Settings/Labels/LabelsList",component:m,parameters:{layout:"padded"},decorators:[a=>c.jsx("div",{className:"mx-auto max-w-md",children:c.jsx(a,{})})],args:{onRename:()=>{},onRecolor:()=>{},onDelete:()=>{}}},e=a=>({labelId:"lbl-1",accountConfigId:"acc-1",name:"Receipts",color:"Blue",createdAt:0,updatedAt:0,filterCount:0,folders:[],...a}),i=[e({labelId:"lbl-1",name:"Receipts",color:"Blue",filterCount:0}),e({labelId:"lbl-2",name:"Travel",color:"Green",filterCount:1}),e({labelId:"lbl-3",name:"Urgent",color:"Red",filterCount:3})],p=[...i,e({labelId:"lbl-4",name:"Newsletters",color:"Yellow",filterCount:2}),e({labelId:"lbl-5",name:"Work",color:"Purple",filterCount:0}),e({labelId:"lbl-6",name:"Family",color:"Teal",filterCount:0}),e({labelId:"lbl-7",name:"Finance",color:"Orange",filterCount:4}),e({labelId:"lbl-8",name:"Recruiting",color:"Gray",filterCount:1}),e({labelId:"lbl-9",name:"Quarterly compliance filings that need a second look",color:"Default",filterCount:1})],r={args:{labels:[]}},t={args:{labels:i}},o={name:"Few (dark)",parameters:{theme:"dark"},args:{labels:i}},s={args:{labels:p}},l={args:{labels:i},play:async({canvasElement:a})=>{a.querySelector('button[aria-label="Rename label Receipts"]')?.click()}},n={args:{labels:i,deletingLabelId:"lbl-2"}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    labels: []
  }
}`,...r.parameters?.docs?.source},description:{story:"No labels yet — the empty-state copy points at the create form below.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source},description:{story:"A delete in flight — the row's delete button disables.",...n.parameters?.docs?.description}}};const Q=["Empty","Few","FewDark","Many","Renaming","Deleting"];export{n as Deleting,r as Empty,t as Few,o as FewDark,s as Many,l as Renaming,Q as __namedExportsOrder,P as default};
