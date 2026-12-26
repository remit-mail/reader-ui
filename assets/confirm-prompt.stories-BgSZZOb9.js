import{j as n}from"./iframe-CupnK-LR.js";import{C as l}from"./confirm-prompt-Dk0pwYgk.js";import{C as u}from"./confirm-action-BNh3LuG1.js";import"./preload-helper-PPVm8Dsz.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-CKKTfPOi.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useLabelableId-D3YjW1W8.js";import"./useValueChanged-CsFUmF2L.js";import"./spinner-dlqP9a-N.js";import"./loader-circle-CY2Txv76.js";const{expect:i,screen:s,userEvent:d,waitFor:y}=__STORYBOOK_MODULE_TEST__,ie={title:"Overlays/Confirmations",component:l,parameters:{layout:"fullscreen"},args:{isOpen:!0,title:"Permanently delete 3 messages?",description:"They are erased from the mail server. This cannot be undone.",confirmLabel:"Delete permanently",destructive:!0,onConfirm:()=>{},onCancel:()=>{}}},m=async()=>{const c=await s.findByRole("button",{name:"Cancel"});await y(()=>i(c).toHaveFocus())},p={globals:{viewport:{value:"mobile"}}},r={play:m},o={...p,play:m},t={args:{isBusy:!0,confirmLabel:"Deleting…"}},e={render:()=>n.jsx("div",{className:"max-w-2xl p-6",children:n.jsx(u,{label:"Empty Trash",description:"Every message in the Trash is erased from the mail server. This cannot be undone.",confirmLabel:"Empty Trash",destructive:!0,onConfirm:()=>{}})}),play:async()=>{await d.click(s.getByRole("button",{name:"Empty Trash"})),await i(s.getByRole("button",{name:"Cancel"})).toHaveFocus()}},a={...p,...e};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  play: cancelHasFocus
}`,...r.parameters?.docs?.source},description:{story:"For a shortcut, a swipe or a menu item: nothing on the page starts it.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  ...phone,
  play: cancelHasFocus
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    isBusy: true,
    confirmLabel: "Deleting…"
  }
}`,...t.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-2xl p-6">
            <ConfirmAction label="Empty Trash" description="Every message in the Trash is erased from the mail server. This cannot be undone." confirmLabel="Empty Trash" destructive onConfirm={() => {}} />
        </div>,
  play: async () => {
    await userEvent.click(screen.getByRole("button", {
      name: "Empty Trash"
    }));
    await expect(screen.getByRole("button", {
      name: "Cancel"
    })).toHaveFocus();
  }
}`,...e.parameters?.docs?.source},description:{story:"For one button on the page: the question takes the button's place.",...e.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...InPlace
}`,...a.parameters?.docs?.source}}};const me=["Prompt","PromptPhone","Busy","InPlace","InPlacePhone"];export{t as Busy,e as InPlace,a as InPlacePhone,r as Prompt,o as PromptPhone,me as __namedExportsOrder,ie as default};
