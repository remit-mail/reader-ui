import{j as s}from"./iframe-wrmODriB.js";import{A as c}from"./account-service-toggles-BJGel_kc.js";import{R as n}from"./row-actions-qmKLrETT.js";import{A as p}from"./settings-screen-Dw-yW_5k.js";import{T as d}from"./trash-BOTUFfr_.js";import"./preload-helper-PPVm8Dsz.js";import"./account-service-choice-Cr6uEF6d.js";import"./failure-alert-CNfo3E6S.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./checkbox-Ji7W9gzL.js";import"./minus-CNt3r8oI.js";import"./check-C2zXITCu.js";import"./useControlled-DINU6rKk.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useAriaLabelledBy-CWhCa0DB.js";import"./useValueChanged-BhDj7db-.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./field-DB9wt-GR.js";import"./switch-CIG1SoSE.js";import"./notice-place-DAi8IUt5.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./badge-BQFo9QPS.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./useTimeout-CCzm40A2.js";import"./side-panel-B4Yx6fUG.js";import"./overlay-scope-CbKwjTvH.js";import"./RightPanel-BdzWwm40.js";import"./pane-CLwQT48q.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./menu-BmdQNp5R.js";import"./info-BAo2B1Nr.js";const m={label:"Remove account",iconOnly:!0,icon:s.jsx(d,{className:"size-3.5"}),onClick:()=>{}},l=s.jsx(n,{actions:[{label:"Manage",onClick:()=>{}}],destructive:m}),vr={title:"Design System/Settings/AccountHealthCard",component:p,parameters:{layout:"padded"},args:{label:"Personal",email:"alice.tan@gmail.example",connector:"Gmail",checkedLabel:"checked 2 minutes ago",trailing:l}},r={},o={args:{muted:!0}},t={args:{errorDetail:"AUTHENTICATIONFAILED: Invalid credentials"}},a={args:{email:"alice.tan.with.a.long.name@department.northwind.example"}},e={args:{connector:"Google",children:s.jsx(c,{providerName:"Google",offered:["Mail","Calendar"],enabled:["Mail","Calendar"],consented:["Mail","Calendar"],onRequestChange:()=>{}})}},i={args:{connector:"Google Calendar",trailing:s.jsx(n,{destructive:m})}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source},description:{story:"An account that works says when it was checked, and has no mark.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    muted: true
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    errorDetail: "AUTHENTICATIONFAILED: Invalid credentials"
  }
}`,...t.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    email: "alice.tan.with.a.long.name@department.northwind.example"
  }
}`,...a.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    connector: "Google",
    children: <AccountServiceToggles providerName="Google" offered={["Mail", "Calendar"]} enabled={["Mail", "Calendar"]} consented={["Mail", "Calendar"]} onRequestChange={() => undefined} />
  }
}`,...e.parameters?.docs?.source},description:{story:"What belongs to this account alone stands in its own card.",...e.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    connector: "Google Calendar",
    trailing: <RowActions destructive={remove} />
  }
}`,...i.parameters?.docs?.source}}};const wr=["Works","Muted","WithError","LongAddress","WithSwitches","OneButton"];export{a as LongAddress,o as Muted,i as OneButton,t as WithError,e as WithSwitches,r as Works,wr as __namedExportsOrder,vr as default};
