import{r as d,j as a}from"./iframe-CupnK-LR.js";import{I as y}from"./inbox-3JSwJdT_.js";import{P as w}from"./palette-BPwBEwbJ.js";import{T as h}from"./tag-CVBZfQ6T.js";import{S as B}from"./sender-group-switch-BAjY_Cln.js";import{S as R}from"./settings-screen-6uu6g5Iu.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./cn-9uPUWyqs.js";import"./menu-DhC0pLJ0.js";import"./info-BZB0Kc5B.js";import"./notice-place-CvJ6_FIs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./badge-BS4pm0_1.js";import"./index-BFE4cMjq.js";import"./useRenderElement-B_Ug7toX.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./index-DTJy1kls.js";import"./overlay-scope-CKKTfPOi.js";import"./RightPanel-BFk7Dsp0.js";import"./button-DpGhY1ZP.js";import"./pane-CLwQT48q.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";const{expect:o,screen:c,userEvent:s,waitFor:v,within:m}=__STORYBOOK_MODULE_TEST__,ge={title:"Layout/Settings layout"},u=[{id:"accounts",label:"Accounts",icon:a.jsx(y,{className:"size-4"})},{id:"labels",label:"Labels",icon:a.jsx(h,{className:"size-4"})},{id:"appearance",label:"Appearance",icon:a.jsx(w,{className:"size-4"})}],i={parameters:{layout:"fullscreen"},globals:{viewport:{value:"desktop"}},render:()=>{const[t,e]=d.useState("accounts"),n=u.find(({id:p})=>p===t)?.label??"";return a.jsx(R,{items:u,activeId:t,title:n,description:"What this category sets.",help:"Longer help stays closed until someone asks for it.",onSelect:e,onBackToMail:()=>{},children:a.jsxs("p",{className:"text-sm",children:["The settings of ",n,"."]})})},play:async({canvasElement:t})=>{const e=m(t);await s.click(e.getByRole("button",{name:"Labels"})),await o(e.getByRole("heading",{level:1})).toHaveTextContent("Labels");const n=e.getByRole("button",{name:"About Labels"});await s.click(n),await c.findByRole("dialog",{name:"About Labels"}),await s.keyboard("{Escape}"),await v(()=>o(n).toHaveFocus()),await o(c.queryByRole("dialog")).toBeNull()}},r={...i,globals:{viewport:{value:"mobile"}},play:async({canvasElement:t})=>{const e=m(t);for(const p of["Back to mail","Open settings menu",/^About/]){const{width:g,height:b}=e.getByRole("button",{name:p}).getBoundingClientRect();await o(Math.min(g,b)).toBeGreaterThanOrEqual(44)}await s.click(e.getByRole("button",{name:"Open settings menu"}));const n=m(await c.findByRole("dialog"));await s.click(n.getByRole("button",{name:"Appearance"})),await v(()=>o(c.queryByRole("dialog")).toBeNull()),await o(e.getByRole("heading",{level:1})).toHaveTextContent("Appearance")}},l={render:()=>{const[t,e]=d.useState("vip");return a.jsx("div",{className:"flex h-96 p-8",children:a.jsx(B,{active:t,onSelect:e,options:[{id:"vip",label:"VIPs",count:12},{id:"muted",label:"Muted",count:null},{id:"blocked",label:"Blocked",count:null}]})})}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  parameters: {
    layout: "fullscreen"
  },
  globals: {
    viewport: {
      value: "desktop"
    }
  },
  render: () => {
    const [active, setActive] = useState("accounts");
    const title = CATEGORIES.find(({
      id
    }) => id === active)?.label ?? "";
    return <SettingsLayout items={CATEGORIES} activeId={active} title={title} description="What this category sets." help="Longer help stays closed until someone asks for it." onSelect={setActive} onBackToMail={() => undefined}>
                <p className="text-sm">The settings of {title}.</p>
            </SettingsLayout>;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Labels"
    }));
    await expect(canvas.getByRole("heading", {
      level: 1
    })).toHaveTextContent("Labels");
    const about = canvas.getByRole("button", {
      name: "About Labels"
    });
    await userEvent.click(about);
    await screen.findByRole("dialog", {
      name: "About Labels"
    });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(about).toHaveFocus());
    await expect(screen.queryByRole("dialog")).toBeNull();
  }
}`,...i.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  ...Layout,
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    for (const name of ["Back to mail", "Open settings menu", /^About/]) {
      const {
        width,
        height
      } = canvas.getByRole("button", {
        name
      }).getBoundingClientRect();
      await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }
    await userEvent.click(canvas.getByRole("button", {
      name: "Open settings menu"
    }));
    const menu = within(await screen.findByRole("dialog"));
    await userEvent.click(menu.getByRole("button", {
      name: "Appearance"
    }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("heading", {
      level: 1
    })).toHaveTextContent("Appearance");
  }
}`,...r.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [active, setActive] = useState("vip");
    return <div className="flex h-96 p-8">
                <SenderGroupSwitch active={active} onSelect={setActive} options={[{
        id: "vip",
        label: "VIPs",
        count: 12
      }, {
        id: "muted",
        label: "Muted",
        count: null
      }, {
        id: "blocked",
        label: "Blocked",
        count: null
      }]} />
            </div>;
  }
}`,...l.parameters?.docs?.source}}};const be=["Layout","LayoutPhone","SenderGroupSwitchRail"];export{i as Layout,r as LayoutPhone,l as SenderGroupSwitchRail,be as __namedExportsOrder,ge as default};
