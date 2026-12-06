import{j as d}from"./iframe-ClOepYeZ.js";import{T as m}from"./touch-list-D-W_QcD8.js";import"./preload-helper-PPVm8Dsz.js";import"./swipeable-row-CGCmeqw2.js";import"./use-gesture-react.esm-mxTQ8rm0.js";import"./cn-IyxL_b2c.js";import"./avatar-hZ2bqAR_.js";import"./message-row-BTQfPVOe.js";import"./category-presentation-4vprz89G.js";import"./keymap-dispatch-DTaqnLKC.js";import"./roving-focus-TmFDHTkA.js";import"./badge-BSnxnnKQ.js";import"./folder-role-B8qZn2Lk.js";import"./folder-tree-lS__Eg2V.js";import"./inbox-w5YyUboX.js";import"./createLucideIcon-B-JOS_DK.js";import"./file-text-CdOEcRh4.js";import"./send-re6PqgfQ.js";import"./mails-BaH7Org2.js";import"./octagon-alert-BcluQ7Le.js";import"./trash-Dem8_cPJ.js";import"./star-CT5ncd3P.js";import"./label-chip-7Kq1lvCg.js";import"./label-color-CbbIIEbk.js";import"./message-settlement-1dK-QbTW.js";import"./cloud-off-DArt4uv2.js";import"./spam-row-marker-C0qReWCN.js";import"./paperclip-B061nzLo.js";import"./shield-alert-Dh5mcvsi.js";import"./triangle-alert-BJ58Txlp.js";import"./check-TfiN-s93.js";import"./mail-CfvX7_UW.js";import"./mail-open-DpFmm3b8.js";import"./refresh-cw-CvtQzq3O.js";const c=[{id:"today",label:"Today",threads:[{id:"t1",accountId:"a1",fromName:"Priya Nair",fromEmail:"priya@example.com",subject:"Design review tomorrow",snippet:"Can we move it to 2pm? I have a conflict in the morning.",timeLabel:"8:15",isRead:!1,messageCount:3},{id:"t2",accountId:"a1",fromName:"Alex Rivera",fromEmail:"alex@example.com",subject:"Re: Q3 planning notes",snippet:"Sounds good — pushed the deck to the shared drive.",timeLabel:"9:42",isRead:!0},{id:"t3",accountId:"a1",fromName:"Dana Lopez",fromEmail:"dana@example.com",subject:"Invoice for May",snippet:"Please find the attached invoice, due end of month.",timeLabel:"Wed",isRead:!0,hasAttachment:!0}]}],H={title:"Playground/Shipped/Mail/TouchListBody",component:m,parameters:{layout:"padded"},args:{sections:c,selectionMode:!1,checkedIds:new Set,refreshing:!1,onToggleCheck:()=>{},onEnterSelection:()=>{},onOpenThread:()=>{},onRefresh:()=>{}},render:e=>d.jsx("div",{className:"flex h-[700px] w-[390px] flex-col rounded-md border border-line",children:d.jsx(m,{...e})})},s={},a={args:{refreshing:!0}},i={args:{selectionMode:!0,checkedIds:new Set(["t1","t3"])}},t={args:{selectionMode:!0,checkedIds:new Set(c.flatMap(e=>e.threads.map(n=>n.id)))}},o={args:{selectionMode:!0,checkedIds:new Set}},r={args:{selectionMode:!0,checkedIds:new Set(c.flatMap(e=>e.threads.map(n=>n.id))),busy:!0}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:"{}",...s.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    refreshing: true
  }
}`,...a.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    selectionMode: true,
    checkedIds: new Set(["t1", "t3"])
  }
}`,...i.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    selectionMode: true,
    checkedIds: new Set(sections.flatMap(section => section.threads.map(t => t.id)))
  }
}`,...t.parameters?.docs?.source},description:{story:"Every row checked — the ceiling a select-all control drives toward.",...t.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    selectionMode: true,
    checkedIds: new Set<string>()
  }
}`,...o.parameters?.docs?.source},description:{story:"Selection mode with nothing checked. `TouchListBody` itself has no floor —\nthe auto-exit-at-zero contract belongs to the caller (`MessageListPane`,\nproduction `MessageList.tsx`), which this component doesn't own.",...o.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    selectionMode: true,
    checkedIds: new Set(sections.flatMap(section => section.threads.map(t => t.id))),
    busy: true
  }
}`,...r.parameters?.docs?.source},description:{story:"A bulk delete is running against the checked rows: they stay checked but\ndim, and stop responding to taps — no more opening a message that's\nmid-delete. Pairs with `SelectionTopBar`'s `DeletingWithProgress` story.",...r.parameters?.docs?.description}}};const J=["Default","Refreshing","SelectionMode","SelectionModeAllChecked","SelectionModeNoneChecked","SelectionModeBusy"];export{s as Default,a as Refreshing,i as SelectionMode,t as SelectionModeAllChecked,r as SelectionModeBusy,o as SelectionModeNoneChecked,J as __namedExportsOrder,H as default};
