import{j as s}from"./iframe-CupnK-LR.js";import{M as g}from"./mail-row-swipes-DfL3GnV6.js";import{C as v,c as T}from"./message-row-DagY3tIA.js";import"./preload-helper-PPVm8Dsz.js";import"./archive-D-ophUrp.js";import"./createLucideIcon-DFQQEYhr.js";import"./trash-PLN4anYc.js";import"./swipeable-row-ONTl6y7l.js";import"./use-swipe-navigation-D3r5otQR.js";import"./cn-9uPUWyqs.js";import"./category-presentation-BH8V4nx6.js";import"./check-DbeHJhw9.js";import"./paperclip-DBKEoxQ8.js";import"./shield-alert-BFeROg7C.js";import"./star-oWyN1JBF.js";import"./triangle-alert-DZtnsUo5.js";import"./folder-role-BoP6c2Q2.js";import"./file-text-CH2L6TZi.js";import"./inbox-3JSwJdT_.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./folder-tree-lS__Eg2V.js";import"./label-chip-D8mFnXnb.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./message-settlement-CmiWZave.js";import"./cloud-off-BNKGc_7E.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./spam-row-marker-Dqevu4Ll.js";const{expect:p,fireEvent:h,within:E}=__STORYBOOK_MODULE_TEST__,mt={title:"Mail/Row swipes",component:g,globals:{viewport:{value:"mobile"}},args:{onTrash:()=>{},onArchive:()=>{},children:s.jsx("button",{type:"button",className:T({}),children:s.jsx(v,{thread:{id:"choir",fromName:"Choir board",subject:"Choir practice moves to Tuesday",snippet:"The hall is taken on Monday, so we sing a day later.",timeLabel:"9:42",isRead:!1}})})},decorators:[t=>s.jsx("div",{className:"p-2",children:s.jsx(t,{})})]},c=async(t,u)=>{const a=await E(t).findByRole("button",{name:/Choir/}),{left:d,top:w,width:y}=a.getBoundingClientRect(),l=m=>({pointerId:1,pointerType:"touch",isPrimary:!0,buttons:1,clientX:d+y/2+m,clientY:w+20});h.pointerDown(a,l(0));for(const m of[.25,.5,.75,1])h.pointerMove(a,l(u*m));return a.getBoundingClientRect().left-d},i={},o={play:async({canvasElement:t})=>{await p(await c(t,-70)).toBeLessThan(0)}},r={play:async({canvasElement:t})=>{await p(await c(t,-150)).toBeLessThan(-96)}},n={play:async({canvasElement:t})=>{await p(await c(t,150)).toBeGreaterThan(96)}},e={args:{onArchive:void 0},play:async({canvasElement:t})=>{await p(await c(t,150)).toBe(0)}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:"{}",...i.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    await expect(await drag(canvasElement, -70)).toBeLessThan(0);
  }
}`,...o.parameters?.docs?.source},description:{story:"Letting go here slides the row back.",...o.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    await expect(await drag(canvasElement, -150)).toBeLessThan(-96);
  }
}`,...r.parameters?.docs?.source},description:{story:"The full colour says that letting go now moves the mail to Trash.",...r.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    await expect(await drag(canvasElement, 150)).toBeGreaterThan(96);
  }
}`,...n.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    onArchive: undefined
  },
  play: async ({
    canvasElement
  }) => {
    await expect(await drag(canvasElement, 150)).toBe(0);
  }
}`,...e.parameters?.docs?.source},description:{story:"A side without an action doesn't move, such as Archive in Starred.",...e.parameters?.docs?.description}}};const dt=["AtRest","TooShort","FarEnoughForTrash","FarEnoughForArchive","TrashOnly"];export{i as AtRest,n as FarEnoughForArchive,r as FarEnoughForTrash,o as TooShort,e as TrashOnly,dt as __namedExportsOrder,mt as default};
