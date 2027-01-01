import{j as s}from"./iframe-wrmODriB.js";import{S as y}from"./swipeable-row-CXSB3ceE.js";import{T as f}from"./trash-BOTUFfr_.js";import{A as T}from"./archive-AistZemy.js";import{C as b,c as E}from"./message-row-TrDoU868.js";import"./preload-helper-PPVm8Dsz.js";import"./use-swipe-navigation-BIMpsWbT.js";import"./cn-9uPUWyqs.js";import"./createLucideIcon-r-G-k1tZ.js";import"./category-presentation-DSVhe8pq.js";import"./folder-role-Bj_clm3I.js";import"./folder-tree-DSOoVelb.js";import"./inbox-FgrH2rNO.js";import"./file-text-D1BRCAQg.js";import"./send-l2_KIt0c.js";import"./octagon-alert-BtD9B7wH.js";import"./star-Da6V-JXp.js";import"./label-chip-Db1DwYpC.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BQFo9QPS.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./message-settlement-CVrvNF00.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./useButton-4f5BQkbv.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./cloud-off-X50Nc-GB.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./spam-row-marker-CZhrgbiJ.js";import"./paperclip-Cc_b6X-y.js";import"./check-C2zXITCu.js";function w({onTrash:e,onArchive:i,children:t}){return s.jsx(y,{actOnRelease:!0,leading:i&&{label:"Archive",icon:T,onAct:i},trailing:e&&{label:"Trash",icon:f,onAct:e},children:t})}w.__docgenInfo={description:`The two swipes on a row of mail. One movement does it: letting go past 96px
acts, letting go sooner slides the row back. A side that is left out doesn't
move. Both actions are also buttons on the open email.`,methods:[],displayName:"MailRowSwipes",props:{onTrash:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:`Left. Leave it out where deleting would erase the email or ask first: a
swipe never erases mail for good.`},onArchive:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:"Right. Leave it out where there is nothing to archive, or no Archive folder."},children:{required:!0,tsType:{name:"ReactNode"},description:""}}};const{expect:p,fireEvent:u,within:R}=__STORYBOOK_MODULE_TEST__,me={title:"Design System/Mail/Row swipes",component:w,globals:{viewport:{value:"mobile"}},args:{onTrash:()=>{},onArchive:()=>{},children:s.jsx("button",{type:"button",className:E({}),children:s.jsx(b,{thread:{id:"choir",fromName:"Choir board",subject:"Choir practice moves to Tuesday",snippet:"The hall is taken on Monday, so we sing a day later.",timeLabel:"9:42",isRead:!1}})})},decorators:[e=>s.jsx("div",{className:"p-2",children:s.jsx(e,{})})]},m=async(e,i)=>{const t=await R(e).findByRole("button",{name:/Choir/}),{left:l,top:g,width:v}=t.getBoundingClientRect(),h=d=>({pointerId:1,pointerType:"touch",isPrimary:!0,buttons:1,clientX:l+v/2+d,clientY:g+20});u.pointerDown(t,h(0));for(const d of[.25,.5,.75,1])u.pointerMove(t,h(i*d));return t.getBoundingClientRect().left-l},n={},o={play:async({canvasElement:e})=>{await p(await m(e,-70)).toBeLessThan(0)}},r={play:async({canvasElement:e})=>{await p(await m(e,-150)).toBeLessThan(-96)}},c={play:async({canvasElement:e})=>{await p(await m(e,150)).toBeGreaterThan(96)}},a={args:{onArchive:void 0},play:async({canvasElement:e})=>{await p(await m(e,150)).toBe(0)}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source},description:{story:"The full colour says that letting go now moves the mail to Trash.",...r.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    await expect(await drag(canvasElement, 150)).toBeGreaterThan(96);
  }
}`,...c.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    onArchive: undefined
  },
  play: async ({
    canvasElement
  }) => {
    await expect(await drag(canvasElement, 150)).toBe(0);
  }
}`,...a.parameters?.docs?.source},description:{story:"A side without an action doesn't move, such as Archive in Starred.",...a.parameters?.docs?.description}}};const de=["AtRest","TooShort","FarEnoughForTrash","FarEnoughForArchive","TrashOnly"];export{n as AtRest,c as FarEnoughForArchive,r as FarEnoughForTrash,o as TooShort,a as TrashOnly,de as __namedExportsOrder,me as default};
