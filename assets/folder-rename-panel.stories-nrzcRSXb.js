import{j as e,r as u}from"./iframe-CupnK-LR.js";import{F as m}from"./folder-rename-panel-BsfF4OTk.js";import"./preload-helper-PPVm8Dsz.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-CKKTfPOi.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useLabelableId-D3YjW1W8.js";import"./useValueChanged-CsFUmF2L.js";const oe={title:"Design System/Folders/FolderRenamePanel",component:m,parameters:{layout:"fullscreen"}};function a({initialName:i="Trash",pending:p,error:d}){const[l,c]=u.useState(i);return e.jsx("div",{className:"h-screen bg-background font-sans",children:e.jsx(m,{open:!0,folderLabel:"Trash",defaultLabel:"Deleted Messages",name:l,onNameChange:c,onSubmit:()=>{},onClose:()=>{},pending:p,error:d})})}const o={name:"Renaming an appointed folder",render:()=>e.jsx(a,{})},r={name:"Name cleared",render:()=>e.jsx(a,{initialName:""})},t={name:"Saving",render:()=>e.jsx(a,{pending:!0})},n={name:"The save failed",render:()=>e.jsx(a,{error:"Couldn't save that name. Please try again."})},s={name:"Phone",globals:{viewport:{value:"mobile"}},render:()=>e.jsx(a,{})};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "Renaming an appointed folder",
  render: () => <Live />
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Name cleared",
  render: () => <Live initialName="" />
}`,...r.parameters?.docs?.source},description:{story:"Cleared: the folder goes back to what the mail server calls it.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  name: "Saving",
  render: () => <Live pending />
}`,...t.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "The save failed",
  render: () => <Live error="Couldn't save that name. Please try again." />
}`,...n.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "Phone",
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  render: () => <Live />
}`,...s.parameters?.docs?.source}}};const te=["Default","Cleared","Saving","Failed","Phone"];export{r as Cleared,o as Default,n as Failed,s as Phone,t as Saving,te as __namedExportsOrder,oe as default};
