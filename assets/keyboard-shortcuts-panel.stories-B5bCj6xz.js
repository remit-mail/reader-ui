import{K as e}from"./keyboard-shortcuts-panel-G78FjKEh.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./keymap-rEjv02Vy.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./overlay-scope-CKKTfPOi.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./kbd-zdqtwQ-E.js";const{expect:p,screen:i,waitFor:a}=__STORYBOOK_MODULE_TEST__,N={title:"Overlays/Keyboard shortcuts",component:e,parameters:{layout:"fullscreen"},args:{isOpen:!0,onClose:()=>{}}},o={play:async()=>{const t=await i.findByRole("dialog");await a(()=>p(t).toHaveFocus())}},r={globals:{viewport:{value:"mobile"}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  play: async () => {
    const panel = await screen.findByRole("dialog");
    await waitFor(() => expect(panel).toHaveFocus());
  }
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile"
    }
  }
}`,...r.parameters?.docs?.source}}};const Q=["Default","Phone"];export{o as Default,r as Phone,Q as __namedExportsOrder,N as default};
