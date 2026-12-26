import{j as e,r as g}from"./iframe-CupnK-LR.js";import{F,a as T,b as k,c as _}from"./filter-sheet-XePTzA75.js";import"./preload-helper-PPVm8Dsz.js";import"./funnel-C-3lvMgl.js";import"./createLucideIcon-DFQQEYhr.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./row-keyboard-4SpR8O0u.js";import"./use-match-media-jCA04E1P.js";import"./drawer-row-iEJsBesW.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./overlay-scope-CKKTfPOi.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./pane-CLwQT48q.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";const{expect:b,screen:c,userEvent:x,waitFor:U}=__STORYBOOK_MODULE_TEST__,N=[{id:"all",label:"All",variant:"secondary"},{id:"personal",label:"Personal",variant:"success-light"},{id:"uncategorized",label:"Unclassified",variant:"secondary"},{id:"newsletters",label:"Newsletters",variant:"info-light"},{id:"marketing",label:"Marketing",variant:"warning-light"},{id:"automated",label:"Automated",variant:"secondary"},{id:"transactional",label:"Transactional",variant:"destructive-light"}],W=[{id:"unread",label:"Unread"},{id:"attachment",label:"Has attachment"},{id:"flagged",label:"Starred"}],Re={title:"Design System/Filters/FilterSheet",component:F,parameters:{layout:"fullscreen"}};function M(){return e.jsx("ul",{className:"divide-y divide-border",children:Array.from({length:12},(l,t)=>e.jsxs("li",{className:"px-3 py-3 text-dense text-muted-foreground",children:["Message ",t+1]},t))})}function r({initialCategory:l="all",initialFilters:t=new Set,initialExpanded:E=!0,hideChrome:j=!1,underAHeader:A=!1,searching:w=!1}){const[R,y]=g.useState(l),[B,f]=g.useState(t),[H,O]=g.useState(E),S={categories:N,filters:W,selectedCategory:R,activeFilters:B,onSelectCategory:y,onToggleFilter:u=>f(P=>{const d=new Set(P);return d.has(u)?d.delete(u):d.add(u),d}),onClear:()=>{y("all"),f(new Set)}},C=e.jsx(F,{...S,hideChrome:j||w,expanded:H,onExpandedChange:O,children:e.jsx(M,{})});return e.jsx("div",{className:"h-[600px] w-[390px] max-w-full",children:A?e.jsxs(T,{filter:S,searching:w,children:[e.jsxs("header",{children:[e.jsxs("div",{className:"flex h-10 items-center gap-1 px-3",children:[e.jsx("h1",{className:"min-w-0 flex-1 truncate px-1 text-sm font-label",children:"Inbox"}),e.jsx(k,{})]}),e.jsx(_,{})]}),C]}):C})}const p={render:()=>e.jsx(r,{initialExpanded:!0})},m={render:()=>e.jsx(r,{initialExpanded:!1,initialCategory:"personal",initialFilters:new Set(["unread","attachment"])})},a={render:()=>e.jsx(r,{initialExpanded:!1,initialCategory:"uncategorized"})},h={render:()=>e.jsx(r,{initialExpanded:!1})},n={render:()=>e.jsx(r,{hideChrome:!0})},i={render:()=>e.jsx(r,{underAHeader:!0,searching:!0,initialCategory:"personal",initialFilters:new Set(["unread","attachment"])})},v={viewport:{value:"mobile"}},s={globals:v,render:()=>e.jsx(r,{underAHeader:!0}),play:async()=>{const l=c.getByRole("button",{name:"Filter"});await x.click(l);const t=await c.findByRole("dialog",{name:"Filter"});await U(()=>b(t).toHaveFocus()),await x.click(c.getByRole("button",{name:"Personal"})),await x.click(c.getByRole("button",{name:"Unread"})),await b(t).toBeVisible()}},o={globals:v,render:()=>e.jsx(r,{underAHeader:!0,initialCategory:"transactional",initialFilters:new Set(["unread","attachment","flagged"])})};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={true} />
}`,...p.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={false} initialCategory="personal" initialFilters={new Set(["unread", "attachment"])} />
}`,...m.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={false} initialCategory="uncategorized" />
}`,...a.parameters?.docs?.source},description:{story:`Unclassified selected. Mail the classifier has not reached is a filterable
value of its own and never folds into Personal (issue #45), so the chip and
its collapsed summary carry their own label and tone.`,...a.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={false} />
}`,...h.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell hideChrome />
}`,...n.parameters?.docs?.source},description:{story:`The same shell with the filter row dropped, which is what a live search does
while no filter is on. The children stay exactly where they were — swapping their parent for a
plain container instead would remount everything under it, including a search
field being typed into.`,...n.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell underAHeader searching initialCategory="personal" initialFilters={new Set(["unread", "attachment"])} />
}`,...i.parameters?.docs?.source},description:{story:"A search takes the caret away, so the header names the filter limiting it.",...i.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  globals: phone,
  render: () => <ControlledShell underAHeader />,
  play: async () => {
    const opener = screen.getByRole("button", {
      name: "Filter"
    });
    await userEvent.click(opener);
    const drawer = await screen.findByRole("dialog", {
      name: "Filter"
    });
    await waitFor(() => expect(drawer).toHaveFocus());
    await userEvent.click(screen.getByRole("button", {
      name: "Personal"
    }));
    await userEvent.click(screen.getByRole("button", {
      name: "Unread"
    }));
    await expect(drawer).toBeVisible();
  }
}`,...s.parameters?.docs?.source},description:{story:"On a phone the list's header holds the button, and the filter is a drawer.",...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  globals: phone,
  render: () => <ControlledShell underAHeader initialCategory="transactional" initialFilters={new Set(["unread", "attachment", "flagged"])} />
}`,...o.parameters?.docs?.source},description:{story:"Closed, a row under the header says which filter is on, and clears it.",...o.parameters?.docs?.description}}};const Be=["Expanded","CollapsedWithActiveFilters","CollapsedWithUnclassified","CollapsedEmpty","ChromeHidden","SearchingWithAFilterOn","Phone","PhoneFilterOn"];export{n as ChromeHidden,h as CollapsedEmpty,m as CollapsedWithActiveFilters,a as CollapsedWithUnclassified,p as Expanded,s as Phone,o as PhoneFilterOn,i as SearchingWithAFilterOn,Be as __namedExportsOrder,Re as default};
