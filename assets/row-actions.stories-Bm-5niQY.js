import{j as e}from"./iframe-CupnK-LR.js";import{R as r}from"./rotate-ccw-CY1yYBYF.js";import{S as i}from"./send-DRfk1elR.js";import{T as t}from"./trash-PLN4anYc.js";import{R as s}from"./row-actions-lpY4z11a.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./loader-circle-CY2Txv76.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const O={title:"Layout/RowActions",component:s,parameters:{layout:"padded"}},n={name:"Secondary + destructive confirm",args:{actions:[{label:"Manage",onClick:()=>{}}],destructive:{label:"Delete",icon:e.jsx(t,{className:"size-3.5"}),iconOnly:!0,onClick:()=>{},confirm:{prompt:"Delete this account?",confirmLabel:"Delete account"}}}},o={args:{actions:[{label:"Reconnect",variant:"secondary",onClick:()=>{}}],destructive:{label:"Delete",icon:e.jsx(t,{className:"size-3.5"}),iconOnly:!0,onClick:()=>{},confirm:{prompt:"Delete this account?",confirmLabel:"Delete account"}}}},a={args:{actions:[{label:"Reconnect",variant:"secondary",busy:!0,busyLabel:"Redirecting…",onClick:()=>{}}]}},c={name:"Outbox — failed row",args:{actions:[{label:"Retry sending",icon:e.jsx(r,{className:"size-3.5"}),iconOnly:!0,onClick:()=>{}},{label:"Edit as draft",icon:e.jsx(i,{className:"size-3.5"}),iconOnly:!0,onClick:()=>{}}],destructive:{label:"Delete message",icon:e.jsx(t,{className:"size-3.5"}),iconOnly:!0,onClick:()=>{}}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "Secondary + destructive confirm",
  args: {
    actions: [{
      label: "Manage",
      onClick: () => undefined
    }],
    destructive: {
      label: "Delete",
      icon: <Trash className="size-3.5" />,
      iconOnly: true,
      onClick: () => undefined,
      confirm: {
        prompt: "Delete this account?",
        confirmLabel: "Delete account"
      }
    }
  }
}`,...n.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    actions: [{
      label: "Reconnect",
      variant: "secondary",
      onClick: () => undefined
    }],
    destructive: {
      label: "Delete",
      icon: <Trash className="size-3.5" />,
      iconOnly: true,
      onClick: () => undefined,
      confirm: {
        prompt: "Delete this account?",
        confirmLabel: "Delete account"
      }
    }
  }
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    actions: [{
      label: "Reconnect",
      variant: "secondary",
      busy: true,
      busyLabel: "Redirecting…",
      onClick: () => undefined
    }]
  }
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "Outbox — failed row",
  args: {
    actions: [{
      label: "Retry sending",
      icon: <RotateCcw className="size-3.5" />,
      iconOnly: true,
      onClick: () => undefined
    }, {
      label: "Edit as draft",
      icon: <Send className="size-3.5" />,
      iconOnly: true,
      onClick: () => undefined
    }],
    destructive: {
      label: "Delete message",
      icon: <Trash className="size-3.5" />,
      iconOnly: true,
      onClick: () => undefined
    }
  }
}`,...c.parameters?.docs?.source}}};const x=["SecondaryWithDestructiveConfirm","Reconnect","Reconnecting","OutboxFailedRow"];export{c as OutboxFailedRow,o as Reconnect,a as Reconnecting,n as SecondaryWithDestructiveConfirm,x as __namedExportsOrder,O as default};
