import{j as n}from"./iframe-wrmODriB.js";import{C as l}from"./confirm-prompt-CEnmpk8b.js";import{C as u}from"./confirm-action-C5jlh5Ox.js";import"./preload-helper-PPVm8Dsz.js";import"./side-panel-B4Yx6fUG.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./overlay-scope-CbKwjTvH.js";import"./use-match-media-BpMfV3et.js";import"./notice-place-DAi8IUt5.js";import"./RightPanel-BdzWwm40.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-r-G-k1tZ.js";import"./x-ceSAjDBL.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./field-DB9wt-GR.js";import"./input-Dl-F1azk.js";import"./useLabelableId-DZG7i3L4.js";import"./useValueChanged-BhDj7db-.js";import"./spinner-Cd93wy3k.js";import"./loader-circle-ml-O-Y8j.js";const{expect:i,screen:s,userEvent:d,waitFor:y}=__STORYBOOK_MODULE_TEST__,se={title:"Overlays/Confirmations",component:l,parameters:{layout:"fullscreen"},args:{isOpen:!0,title:"Permanently delete 3 messages?",description:"They are erased from the mail server. This cannot be undone.",confirmLabel:"Delete permanently",destructive:!0,onConfirm:()=>{},onCancel:()=>{}}},m=async()=>{const c=await s.findByRole("button",{name:"Cancel"});await y(()=>i(c).toHaveFocus())},p={globals:{viewport:{value:"mobile"}}},r={play:m},o={...p,play:m},t={args:{isBusy:!0,confirmLabel:"Deleting…"}},e={render:()=>n.jsx("div",{className:"max-w-2xl p-6",children:n.jsx(u,{label:"Empty Trash",description:"Every message in the Trash is erased from the mail server. This cannot be undone.",confirmLabel:"Empty Trash",destructive:!0,onConfirm:()=>{}})}),play:async()=>{await d.click(s.getByRole("button",{name:"Empty Trash"})),await i(s.getByRole("button",{name:"Cancel"})).toHaveFocus()}},a={...p,...e};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source}}};const ne=["Prompt","PromptPhone","Busy","InPlace","InPlacePhone"];export{t as Busy,e as InPlace,a as InPlacePhone,r as Prompt,o as PromptPhone,ne as __namedExportsOrder,se as default};
