import{j as e,r as u}from"./iframe-wrmODriB.js";import{F as m}from"./folder-rename-panel-BTSH6oiQ.js";import"./preload-helper-PPVm8Dsz.js";import"./side-panel-B4Yx6fUG.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./overlay-scope-CbKwjTvH.js";import"./use-match-media-BpMfV3et.js";import"./notice-place-DAi8IUt5.js";import"./RightPanel-BdzWwm40.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-r-G-k1tZ.js";import"./x-ceSAjDBL.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./field-DB9wt-GR.js";import"./input-Dl-F1azk.js";import"./useLabelableId-DZG7i3L4.js";import"./useValueChanged-BhDj7db-.js";const re={title:"Design System/Folders/FolderRenamePanel",component:m,parameters:{layout:"fullscreen"}};function a({initialName:i="Trash",pending:p,error:d}){const[l,c]=u.useState(i);return e.jsx("div",{className:"h-screen bg-background font-sans",children:e.jsx(m,{open:!0,folderLabel:"Trash",defaultLabel:"Deleted Messages",name:l,onNameChange:c,onSubmit:()=>{},onClose:()=>{},pending:p,error:d})})}const o={name:"Renaming an appointed folder",render:()=>e.jsx(a,{})},r={name:"Name cleared",render:()=>e.jsx(a,{initialName:""})},t={name:"Saving",render:()=>e.jsx(a,{pending:!0})},n={name:"The save failed",render:()=>e.jsx(a,{error:"Couldn't save that name. Please try again."})},s={name:"Phone",globals:{viewport:{value:"mobile"}},render:()=>e.jsx(a,{})};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...s.parameters?.docs?.source}}};const ae=["Default","Cleared","Saving","Failed","Phone"];export{r as Cleared,o as Default,n as Failed,s as Phone,t as Saving,ae as __namedExportsOrder,re as default};
