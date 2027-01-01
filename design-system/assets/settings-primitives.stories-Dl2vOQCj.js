import{j as t,r as v}from"./iframe-wrmODriB.js";import{c as w}from"./cn-9uPUWyqs.js";import{S as x}from"./settings-screen-Dw-yW_5k.js";import{I as f}from"./inbox-FgrH2rNO.js";import{T as B}from"./tag-Eol218mL.js";import{c as S}from"./createLucideIcon-r-G-k1tZ.js";import"./preload-helper-PPVm8Dsz.js";import"./notice-place-DAi8IUt5.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./badge-BQFo9QPS.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./side-panel-B4Yx6fUG.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./index-DRubCVoR.js";import"./overlay-scope-CbKwjTvH.js";import"./RightPanel-BdzWwm40.js";import"./button-C3pL_-zL.js";import"./pane-CLwQT48q.js";import"./x-ceSAjDBL.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./menu-BmdQNp5R.js";import"./info-BAo2B1Nr.js";const y={name:"palette",size:24,node:[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]]};y.node;const k=S(y);function g({options:n,active:e,onSelect:a}){return t.jsx("div",{role:"tablist",className:"flex flex-wrap gap-1",children:n.map(o=>{const c=o.id===e;return t.jsxs("button",{type:"button",role:"tab","aria-selected":c,onClick:()=>a(o.id),className:w("flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 desktop:min-h-8",c?"bg-card shadow-xs":"text-muted-foreground hover:bg-card/70 hover:text-foreground"),children:[t.jsx("span",{className:"flex-1 truncate",children:o.label}),t.jsx("span",{className:"text-xs text-faint tabular-nums",children:o.count??"—"})]},o.id)})})}g.__docgenInfo={description:`VIP / Muted / Blocked selector for Senders & Rules. It wraps where
the row runs out of room.`,methods:[],displayName:"SenderGroupSwitch",props:{options:{required:!0,tsType:{name:"Array",elements:[{name:"SenderGroupOption",elements:[{name:"T"}],raw:"SenderGroupOption<T>"}],raw:"SenderGroupOption<T>[]"},description:""},active:{required:!0,tsType:{name:"T"},description:""},onSelect:{required:!0,tsType:{name:"signature",type:"function",raw:"(id: T) => void",signature:{arguments:[{type:{name:"T"},name:"id"}],return:{name:"void"}}},description:""}}};const{expect:i,screen:p,userEvent:s,waitFor:b,within:m}=__STORYBOOK_MODULE_TEST__,ye={title:"Layout/Settings layout"},d=[{id:"accounts",label:"Accounts",icon:t.jsx(f,{className:"size-4"})},{id:"labels",label:"Labels",icon:t.jsx(B,{className:"size-4"})},{id:"appearance",label:"Appearance",icon:t.jsx(k,{className:"size-4"})}],r={parameters:{layout:"fullscreen"},globals:{viewport:{value:"desktop"}},render:()=>{const[n,e]=v.useState("accounts"),a=d.find(({id:o})=>o===n)?.label??"";return t.jsx(x,{items:d,activeId:n,title:a,description:"What this category sets.",help:"Longer help stays closed until someone asks for it.",onSelect:e,onBackToMail:()=>{},children:t.jsxs("p",{className:"text-sm",children:["The settings of ",a,"."]})})},play:async({canvasElement:n})=>{const e=m(n);await s.click(e.getByRole("button",{name:"Labels"})),await i(e.getByRole("heading",{level:1})).toHaveTextContent("Labels");const a=e.getByRole("button",{name:"About Labels"});await s.click(a),await p.findByRole("dialog",{name:"About Labels"}),await s.keyboard("{Escape}"),await b(()=>i(a).toHaveFocus()),await i(p.queryByRole("dialog")).toBeNull()}},l={...r,globals:{viewport:{value:"mobile"}},play:async({canvasElement:n})=>{const e=m(n);for(const o of["Back to mail","Open settings menu",/^About/]){const{width:c,height:h}=e.getByRole("button",{name:o}).getBoundingClientRect();await i(Math.min(c,h)).toBeGreaterThanOrEqual(44)}await s.click(e.getByRole("button",{name:"Open settings menu"}));const a=m(await p.findByRole("dialog"));await s.click(a.getByRole("button",{name:"Appearance"})),await b(()=>i(p.queryByRole("dialog")).toBeNull()),await i(e.getByRole("heading",{level:1})).toHaveTextContent("Appearance")}},u={render:()=>{const[n,e]=v.useState("vip");return t.jsx("div",{className:"flex h-96 p-8",children:t.jsx(g,{active:n,onSelect:e,options:[{id:"vip",label:"VIPs",count:12},{id:"muted",label:"Muted",count:null},{id:"blocked",label:"Blocked",count:null}]})})}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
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
}`,...l.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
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
}`,...u.parameters?.docs?.source}}};const ge=["Layout","LayoutPhone","SenderGroupSwitchRail"];export{r as Layout,l as LayoutPhone,u as SenderGroupSwitchRail,ge as __namedExportsOrder,ye as default};
