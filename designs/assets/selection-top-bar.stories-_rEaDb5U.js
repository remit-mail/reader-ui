import{j as c}from"./iframe-AD56Mv96.js";import{S as l}from"./selection-top-bar-C7x_cqOC.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-B59oU-0Y.js";import"./loader-circle-Dq9IqyMI.js";import"./refresh-cw-DqQVWn7R.js";import"./sparkles-BldBlaet.js";import"./trash-CRfAZrR2.js";import"./cn-9uPUWyqs.js";import"./overlay-scope-BRJUvppS.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-CQZoAGh1.js";import"./dropdown-menu-BuHmKJDy.js";import"./check-DNgOmhZJ.js";import"./chevron-right-C23SHoMI.js";import"./useTimeout-yBjmUrok.js";import"./FloatingRootStore-DovCMPBO.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./visuallyHidden-BI2aS7uD.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./usePositioner-CPTzMfe3.js";import"./getPseudoElementBounds-Dfu7tt5e.js";import"./useScrollLock-CWDnd4AD.js";import"./useValueChanged-DtAD1_3y.js";import"./getHighlightReason-qDOFoZg3.js";import"./store-YZjvI25G.js";import"./CompositeItem-B65qie4o.js";import"./useCompositeItem-BH112nKR.js";import"./safePolygon-XiDmGx_P.js";import"./ToolbarRootContext-BOZ0Tk6v.js";import"./composite-D-OLORHE.js";import"./alert-D-Qc31Jr.js";import"./checkbox-CtU57VTe.js";import"./useLabelableId-CWQraR-Z.js";import"./label-DCMQuIp2.js";import"./progress-BrMTBq7V.js";import"./stringifyLocale-BMPUsiav.js";import"./clamp-DyuOe9kr.js";const V={title:"Mail/Selection & bulk",component:l,parameters:{layout:"padded"},args:{title:"Inbox",onCancel:()=>{},onMarkRead:()=>{},onCheckAgain:()=>{},onJunk:()=>{},onMove:()=>{},onOrganize:()=>{},onDelete:()=>{}},render:d=>c.jsx("div",{className:"w-full rounded-md border border-border",children:c.jsx(l,{...d})})},o={args:{count:3412,statusLabel:'All 3,412 matching "npm" selected',notice:{tone:"info",text:"",action:{label:"Clear selection",onClick:()=>{}}}}},s={...o,globals:{viewport:{value:"mobile",isRotated:!1}}},e={args:{count:0,onSelect:()=>{},selectAll:{checked:!1,onChange:()=>{}}},globals:{viewport:{value:"mobile",isRotated:!1}}},a={...e,args:{...e.args,selecting:!0}},t={args:{count:100,isCounting:!0,statusLabel:"Counting matches… 1,500 so far",notice:{tone:"info",text:"",action:{label:"Stop",onClick:()=>{}}}}},i={...t,globals:{viewport:{value:"mobile",isRotated:!1}}},n={args:{count:3412,statusLabel:"Deleting 1,200 of 3,412…",isBusy:!0,progress:{value:1200,max:3412},notice:{tone:"info",text:"",action:{label:"Stop",onClick:()=>{}}}}},r={args:{count:0,selectAll:{checked:!1,disabled:!0,onChange:()=>{}}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source},description:{story:`The whole search is selected: the count is every message it found, and the
notice offers a way back to the bounded selection.

Every verb the bar carries stays available here (#114), and every one of
them opens the wizard, which names the search and states its count before
anything runs (#508). From the bar's side nothing changes, which is the
point: an escalated selection is a selection.`,...o.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  ...Escalated,
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...s.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    count: 0,
    onSelect: () => undefined,
    selectAll: {
      checked: false,
      onChange: () => undefined
    }
  },
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...e.parameters?.docs?.source},description:{story:"Nothing is ticked: a phone starts with Select, because its rows have no checkbox.",...e.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  ...SelectOnThePhone,
  args: {
    ...SelectOnThePhone.args,
    selecting: true
  }
}`,...a.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    count: 100,
    isCounting: true,
    statusLabel: "Counting matches… 1,500 so far",
    notice: {
      tone: "info",
      text: "",
      action: {
        label: "Stop",
        onClick: () => undefined
      }
    }
  }
}`,...t.parameters?.docs?.source},description:{story:"The search is being read. The number moves, so a long read doesn't look stuck.",...t.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  ...Counting,
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...i.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source},description:{story:`A bulk delete in progress reports a running total via \`statusLabel\` and a
determinate progress bar; the delete button shows its busy spinner (never
disables) and the overflow verbs drop out — nothing here can act mid-delete.
Stop rides on the notice, the way it does while counting: the run outlives
the wizard's run screen, so the bar has to be able to end it too.`,...n.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    count: 0,
    selectAll: {
      checked: false,
      disabled: true,
      onChange: () => undefined
    }
  }
}`,...r.parameters?.docs?.source},description:{story:'Nothing in the list to tick: "Select all" keeps its place, dimmed.',...r.parameters?.docs?.description}}};const X=["Escalated","EscalatedOnThePhone","SelectOnThePhone","SelectingNothingYetOnThePhone","Counting","CountingOnThePhone","DeletingWithProgress","NothingToTick"];export{t as Counting,i as CountingOnThePhone,n as DeletingWithProgress,o as Escalated,s as EscalatedOnThePhone,r as NothingToTick,e as SelectOnThePhone,a as SelectingNothingYetOnThePhone,X as __namedExportsOrder,V as default};
