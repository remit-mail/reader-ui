import{j as e,r as f}from"./iframe-wrmODriB.js";import{F as E,a as W,b as _,c as N}from"./filter-sheet-C1scMXVE.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./drawer-row-zvwcLLQM.js";import"./badge-BQFo9QPS.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./side-panel-B4Yx6fUG.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./overlay-scope-CbKwjTvH.js";import"./notice-place-DAi8IUt5.js";import"./RightPanel-BdzWwm40.js";import"./button-C3pL_-zL.js";import"./pane-CLwQT48q.js";import"./createLucideIcon-r-G-k1tZ.js";import"./x-ceSAjDBL.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./funnel-CTxWzSPC.js";const{expect:m,screen:t,userEvent:w,waitFor:U}=__STORYBOOK_MODULE_TEST__,q=[{id:"all",label:"All",variant:"secondary"},{id:"personal",label:"Personal",variant:"success-light"},{id:"uncategorized",label:"Unclassified",variant:"secondary"},{id:"newsletters",label:"Newsletters",variant:"info-light"},{id:"marketing",label:"Marketing",variant:"warning-light"},{id:"automated",label:"Automated",variant:"secondary"},{id:"transactional",label:"Transactional",variant:"destructive-light"}],M=[{id:"unread",label:"Unread"},{id:"attachment",label:"Has attachment"},{id:"flagged",label:"Starred"}],Ae={title:"Design System/Filters/FilterSheet",component:E,parameters:{layout:"fullscreen"}};function z(){return e.jsx("ul",{className:"divide-y divide-border",children:Array.from({length:12},(n,a)=>e.jsxs("li",{className:"px-3 py-3 text-dense text-muted-foreground",children:["Message ",a+1]},a))})}function r({initialCategory:n="all",initialFilters:a=new Set,initialExpanded:j=!0,hideChrome:A=!1,underAHeader:T=!1,searching:S=!1}){const[R,b]=f.useState(n),[O,C]=f.useState(a),[H,P]=f.useState(j),F={categories:q,filters:M,selectedCategory:R,activeFilters:O,onSelectCategory:b,onToggleFilter:x=>C(k=>{const h=new Set(k);return h.has(x)?h.delete(x):h.add(x),h}),onClear:()=>{b("all"),C(new Set)}},v=e.jsx(E,{...F,hideChrome:A||S,expanded:H,onExpandedChange:P,children:e.jsx(z,{})});return e.jsx("div",{className:"h-[600px] w-[390px] max-w-full",children:T?e.jsxs(W,{filter:F,searching:S,children:[e.jsxs("header",{children:[e.jsxs("div",{className:"flex h-12 items-center gap-1 px-3 md:h-10",children:[e.jsx("h1",{className:"min-w-0 flex-1 truncate px-1 text-sm font-label",children:"Inbox"}),e.jsx(_,{})]}),e.jsx(N,{})]}),v]}):v})}const u={render:()=>e.jsx(r,{initialExpanded:!0})},g={render:()=>e.jsx(r,{initialExpanded:!1,initialCategory:"personal",initialFilters:new Set(["unread","attachment"])})},o={render:()=>e.jsx(r,{initialExpanded:!1,initialCategory:"uncategorized"})},y={render:()=>e.jsx(r,{initialExpanded:!1})},l={render:()=>e.jsx(r,{hideChrome:!0})},i={render:()=>e.jsx(r,{underAHeader:!0,searching:!0,initialCategory:"personal",initialFilters:new Set(["unread","attachment"])})},B={viewport:{value:"mobile"}},c={globals:B,render:()=>e.jsx(r,{underAHeader:!0}),play:async()=>{const n=t.getByRole("button",{name:"Filter"});await w.click(n);const a=await t.findByRole("dialog",{name:"Filter"});await U(()=>m(a).toHaveFocus()),await w.click(t.getByRole("button",{name:"Personal"})),await w.click(t.getByRole("button",{name:"Unread"})),await m(a).toBeVisible()}},s={globals:B,render:()=>e.jsx(r,{underAHeader:!0,initialCategory:"transactional",initialFilters:new Set(["unread","attachment","flagged"])})},d={...s,tags:["!dev"],play:async()=>{await w.click(t.getByRole("button",{name:"Clear filters"})),await m(t.queryByText("Transactional")).toBeNull(),await m(t.getByRole("button",{name:"Filter"})).toHaveFocus()}},p={...i,tags:["!dev"],globals:{viewport:{value:"tablet"}},play:async()=>{const n=t.getByRole("button",{name:"Clear filters"});await m(n.offsetHeight).toBeGreaterThanOrEqual(44)}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={true} />
}`,...u.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={false} initialCategory="personal" initialFilters={new Set(["unread", "attachment"])} />
}`,...g.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={false} initialCategory="uncategorized" />
}`,...o.parameters?.docs?.source},description:{story:`Unclassified selected. Mail the classifier has not reached is a filterable
value of its own and never folds into Personal (issue #45), so the chip and
its collapsed summary carry their own label and tone.`,...o.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell initialExpanded={false} />
}`,...y.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell hideChrome />
}`,...l.parameters?.docs?.source},description:{story:`The same shell with the filter row dropped, which is what a live search does
while no filter is on. The children stay exactly where they were — swapping their parent for a
plain container instead would remount everything under it, including a search
field being typed into.`,...l.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <ControlledShell underAHeader searching initialCategory="personal" initialFilters={new Set(["unread", "attachment"])} />
}`,...i.parameters?.docs?.source},description:{story:"A search takes the caret away, so the header names the filter limiting it.",...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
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
}`,...c.parameters?.docs?.source},description:{story:"On a phone the list's header holds the button, and the filter is a drawer.",...c.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  globals: phone,
  render: () => <ControlledShell underAHeader initialCategory="transactional" initialFilters={new Set(["unread", "attachment", "flagged"])} />
}`,...s.parameters?.docs?.source},description:{story:"Closed, a row under the header says which filter is on, and clears it.",...s.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  ...PhoneFilterOn,
  tags: ["!dev"],
  play: async () => {
    await userEvent.click(screen.getByRole("button", {
      name: "Clear filters"
    }));
    await expect(screen.queryByText("Transactional")).toBeNull();
    await expect(screen.getByRole("button", {
      name: "Filter"
    })).toHaveFocus();
  }
}`,...d.parameters?.docs?.source},description:{story:"The row goes with the filter, so the focus goes to the filter's button.",...d.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  ...SearchingWithAFilterOn,
  tags: ["!dev"],
  globals: {
    viewport: {
      value: "tablet"
    }
  },
  play: async () => {
    const clear = screen.getByRole("button", {
      name: "Clear filters"
    });
    await expect(clear.offsetHeight).toBeGreaterThanOrEqual(44);
  }
}`,...p.parameters?.docs?.source},description:{story:"A finger clears the filter that limits a search.",...p.parameters?.docs?.description}}};const Te=["Expanded","CollapsedWithActiveFilters","CollapsedWithUnclassified","CollapsedEmpty","ChromeHidden","SearchingWithAFilterOn","Phone","PhoneFilterOn","PhoneFilterCleared","TabletSearchingWithAFilterOn"];export{l as ChromeHidden,y as CollapsedEmpty,g as CollapsedWithActiveFilters,o as CollapsedWithUnclassified,u as Expanded,c as Phone,d as PhoneFilterCleared,s as PhoneFilterOn,i as SearchingWithAFilterOn,p as TabletSearchingWithAFilterOn,Te as __namedExportsOrder,Ae as default};
