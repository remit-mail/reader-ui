import{j as s}from"./iframe-CupnK-LR.js";import{S as a}from"./selection-top-bar-BhZ4_7YA.js";import"./preload-helper-PPVm8Dsz.js";import"./arrow-left-BRng3C57.js";import"./createLucideIcon-DFQQEYhr.js";import"./folder-input-DmxBDhYM.js";import"./loader-circle-CY2Txv76.js";import"./mail-open-1oJlejic.js";import"./refresh-cw-DU7Yt_QE.js";import"./shield-alert-BFeROg7C.js";import"./sparkles-ewSvKJBF.js";import"./trash-PLN4anYc.js";import"./cn-9uPUWyqs.js";import"./overflow-menu-DeIXkMH9.js";import"./ellipsis-vertical-CvloRQnL.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./dropdown-menu-By3CdKIy.js";import"./chevron-right-oASp2gMu.js";import"./check-DbeHJhw9.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./DirectionContext-ABOZY7Yp.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./store-BXstjXp3.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";import"./alert-CUDljE4a.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./useLabelableId-D3YjW1W8.js";import"./label-DSnGA6Fc.js";import"./progress-BsAoMi7q.js";import"./stringifyLocale-BMPUsiav.js";import"./clamp-DyuOe9kr.js";const he={title:"Mail/Selection & bulk",component:a,parameters:{layout:"padded"},args:{title:"Inbox",onCancel:()=>{},onMarkRead:()=>{},onCheckAgain:()=>{},onJunk:()=>{},onMove:()=>{},onOrganize:()=>{},onDelete:()=>{}},render:c=>s.jsx("div",{className:"w-full rounded-md border border-border",children:s.jsx(a,{...c})})},e={args:{count:3412,statusLabel:'All 3,412 matching "npm" selected',notice:{tone:"info",text:"",action:{label:"Clear selection",onClick:()=>{}}}}},r={...e,globals:{viewport:{value:"mobile",isRotated:!1}}},o={args:{count:100,isCounting:!0,statusLabel:"Counting matches… 1,500 so far",notice:{tone:"info",text:"",action:{label:"Stop",onClick:()=>{}}}}},i={...o,globals:{viewport:{value:"mobile",isRotated:!1}}},t={args:{count:3412,statusLabel:"Deleting 1,200 of 3,412…",isBusy:!0,progress:{value:1200,max:3412},notice:{tone:"info",text:"",action:{label:"Stop",onClick:()=>{}}}}},n={args:{count:0,selectAll:{checked:!1,disabled:!0,onChange:()=>{}}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...e.parameters?.docs?.source},description:{story:`The whole search is selected: the count is every message it found, and the
notice offers a way back to the bounded selection.

Every verb the bar carries stays available here (#114), and every one of
them opens the wizard, which names the search and states its count before
anything runs (#508). From the bar's side nothing changes, which is the
point: an escalated selection is a selection.`,...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  ...Escalated,
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source},description:{story:"The search is being read. The number moves, so a long read doesn't look stuck.",...o.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  ...Counting,
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  }
}`,...i.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source},description:{story:`A bulk delete in progress reports a running total via \`statusLabel\` and a
determinate progress bar; the delete button shows its busy spinner (never
disables) and the overflow verbs drop out — nothing here can act mid-delete.
Stop rides on the notice, the way it does while counting: the run outlives
the wizard's run screen, so the bar has to be able to end it too.`,...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    count: 0,
    selectAll: {
      checked: false,
      disabled: true,
      onChange: () => undefined
    }
  }
}`,...n.parameters?.docs?.source},description:{story:'Nothing in the list to tick: "Select all" keeps its place, dimmed.',...n.parameters?.docs?.description}}};const ge=["Escalated","EscalatedOnThePhone","Counting","CountingOnThePhone","DeletingWithProgress","NothingToTick"];export{o as Counting,i as CountingOnThePhone,t as DeletingWithProgress,e as Escalated,r as EscalatedOnThePhone,n as NothingToTick,ge as __namedExportsOrder,he as default};
