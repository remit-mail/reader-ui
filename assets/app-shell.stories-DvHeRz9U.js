import{j as e,r as h}from"./iframe-CupnK-LR.js";import{A as f}from"./archive-D-ophUrp.js";import{I as u}from"./inbox-3JSwJdT_.js";import{S as g}from"./settings-aLZ98xak.js";import{S as x}from"./star-oWyN1JBF.js";import{A as p,a as S,S as l}from"./app-shell-CvjpP2gG.js";import{I as y}from"./input-DrBwMY7X.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./calendar-days-DYYRIxZZ.js";import"./mail-DfVncj5I.js";import"./cn-9uPUWyqs.js";import"./notice-place-CvJ6_FIs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./pane-CLwQT48q.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./tooltip-BgcUNpFB.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./safePolygon-DR6j7AzV.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./store-BXstjXp3.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./panel-left-open-FJiPmSI6.js";import"./useLabelableId-D3YjW1W8.js";import"./useValueChanged-CsFUmF2L.js";const{expect:r,userEvent:d,within:m}=__STORYBOOK_MODULE_TEST__,w=[{label:"Inbox",Icon:u},{label:"Starred",Icon:x},{label:"Archive",Icon:f}],B=()=>{const[a,t]=h.useState("mail");return e.jsx("div",{className:"h-dvh",children:e.jsx(p,{sidebar:e.jsx(S,{items:[{id:"mail",label:"Mail",href:"#mail"},{id:"calendar",label:"Calendar",href:"#calendar"}],active:a,onNavigate:t,places:w.map(({label:c,Icon:b})=>e.jsx(l,{icon:e.jsx(b,{"aria-hidden":"true"}),label:c,render:e.jsx("button",{type:"button"})},c)),footer:e.jsx(l,{icon:e.jsx(g,{"aria-hidden":"true"}),label:"Settings",render:e.jsx("a",{href:"#settings"})})}),topBar:e.jsx(y,{type:"search","aria-label":"Search",placeholder:"Search",className:"max-w-md"}),children:e.jsx("div",{className:"h-full rounded-tl-xl bg-card p-6",children:"The page."})})})},ce={title:"Layout/App shell",component:p,parameters:{layout:"fullscreen"},beforeEach:()=>(localStorage.setItem("fabric-sidebar","open"),()=>{localStorage.removeItem("fabric-sidebar"),localStorage.removeItem("fabric-sidebar-width")}),render:()=>e.jsx(B,{})},n=a=>m(a).getByRole("complementary",{name:"Sidebar"}),o={},i={play:async({canvasElement:a})=>{const t=m(n(a));await d.click(t.getByRole("button",{name:"Collapse the sidebar"})),await r(n(a).offsetWidth).toBe(68),await r(t.getByRole("link",{name:"Calendar"})).toBeVisible(),await r(localStorage.getItem("fabric-sidebar")).toBe("collapsed")}},s={play:async({canvasElement:a})=>{m(a).getByRole("separator",{name:"Resize the sidebar"}).focus(),await d.keyboard("{ArrowRight}"),await r(n(a).offsetWidth).toBe(264),await r(localStorage.getItem("fabric-sidebar-width")).toBe("264")}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const sidebar = within(sidebarOf(canvasElement));
    await userEvent.click(sidebar.getByRole("button", {
      name: "Collapse the sidebar"
    }));
    await expect(sidebarOf(canvasElement).offsetWidth).toBe(68);
    await expect(sidebar.getByRole("link", {
      name: "Calendar"
    })).toBeVisible();
    await expect(localStorage.getItem("fabric-sidebar")).toBe("collapsed");
  }
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const handle = within(canvasElement).getByRole("separator", {
      name: "Resize the sidebar"
    });
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(sidebarOf(canvasElement).offsetWidth).toBe(264);
    await expect(localStorage.getItem("fabric-sidebar-width")).toBe("264");
  }
}`,...s.parameters?.docs?.source}}};const le=["Open","Folded","ResizedByKeyboard"];export{i as Folded,o as Open,s as ResizedByKeyboard,le as __namedExportsOrder,ce as default};
