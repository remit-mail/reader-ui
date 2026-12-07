import{j as o}from"./iframe-DcQUd8TX.js";import{S as n}from"./selection-top-bar-C469semV.js";import"./preload-helper-PPVm8Dsz.js";import"./arrow-left-BKVyFp7T.js";import"./createLucideIcon-cebxmw7o.js";import"./folder-input-Bgoaw3Uf.js";import"./loader-circle-D72zYNwN.js";import"./mail-open-D5SU3o3a.js";import"./refresh-cw-DsSOs__s.js";import"./shield-alert-R1321kTO.js";import"./sparkles-6BVoC7Xf.js";import"./trash-zoajb397.js";import"./banner-CoytLFwF.js";import"./x-BQ0EIaQU.js";import"./cn-IyxL_b2c.js";import"./button-BBLZgXZ0.js";import"./checkbox-BKGOEV3I.js";import"./check-BqAyOwhW.js";import"./minus-8khfSVPl.js";import"./popover-menu-B5fxXjoH.js";import"./index-CsGyoAsy.js";import"./index-CcGK8Ayw.js";import"./overlay-scope-CzL74yMH.js";import"./keymap-dispatch-DTaqnLKC.js";import"./progress-bar-B6SBygt5.js";const A={title:"Mail/Selection & bulk",component:n,parameters:{layout:"padded"},args:{title:"Inbox",onCancel:()=>{},onMarkRead:()=>{},onCheckAgain:()=>{},onJunk:()=>{},onMove:()=>{},onOrganize:()=>{},onDelete:()=>{}},render:r=>o.jsx("div",{className:"w-full rounded-md border border-line",children:o.jsx(n,{...r})})},e={args:{count:3412,statusLabel:'All 3,412 matching "npm" selected',notice:{tone:"info",text:"",action:{label:"Clear selection",onClick:()=>{}}}}},t={args:{count:3412,statusLabel:"Deleting 1,200 of 3,412…",isBusy:!0,progress:{value:1200,max:3412},notice:{tone:"info",text:"",action:{label:"Stop",onClick:()=>{}}}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    count: 3412,
    statusLabel: 'All 3,412 matching "npm" selected',
    notice: {
      tone: "info",
      text: "",
      action: {
        label: "Clear selection",
        onClick: () => undefined
      }
    }
  }
}`,...e.parameters?.docs?.source},description:{story:`Selection has been escalated to the search query: the count names the
query's total, not a materialized id count, and the notice offers a way
back to the bounded selection.

Every verb the bar carries stays available here (#114), and every one of
them opens the wizard, which names the predicate and states its count before
anything runs (#508). From the bar's side nothing changes, which is the
point: an escalated selection is a selection.`,...e.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    count: 3412,
    statusLabel: "Deleting 1,200 of 3,412…",
    isBusy: true,
    progress: {
      value: 1200,
      max: 3412
    },
    notice: {
      tone: "info",
      text: "",
      action: {
        label: "Stop",
        onClick: () => undefined
      }
    }
  }
}`,...t.parameters?.docs?.source},description:{story:"A bulk delete in progress reports a running total via `statusLabel` and a\ndeterminate `ProgressBar`; the delete button shows its busy spinner (never\ndisables) and the overflow verbs drop out — nothing here can act mid-delete.\nStop rides on the notice, the way it does while counting: the run outlives\nthe wizard's run screen, so the bar has to be able to end it too.",...t.parameters?.docs?.description}}};const B=["Escalated","DeletingWithProgress"];export{t as DeletingWithProgress,e as Escalated,B as __namedExportsOrder,A as default};
