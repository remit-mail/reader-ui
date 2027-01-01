import{r as C,j as a}from"./iframe-wrmODriB.js";import{c as j}from"./calendar-color-B3b52UcH.js";import{c as B}from"./cn-9uPUWyqs.js";import{c as A}from"./account-service-choice-Cr6uEF6d.js";import{B as L}from"./button-C3pL_-zL.js";import{C as R}from"./checkbox-Ji7W9gzL.js";import{C as O}from"./chevron-down-i4Ub_Zzh.js";import{C as V}from"./chevron-right-CpQ_qf9R.js";import{c as _}from"./createLucideIcon-r-G-k1tZ.js";import{T as H}from"./triangle-alert-_kawEMNS.js";import"./preload-helper-PPVm8Dsz.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./field-DB9wt-GR.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./minus-CNt3r8oI.js";import"./check-C2zXITCu.js";import"./useControlled-DINU6rKk.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useAriaLabelledBy-CWhCa0DB.js";import"./useValueChanged-BhDj7db-.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";const S={name:"circle-pause",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"10",x2:"10",y1:"15",y2:"9",key:"c1nkhi"}],["line",{x1:"14",x2:"14",y1:"15",y2:"9",key:"h65svq"}]],aliases:["pause-circle"]};S.node;const P=_(S);function q(n){const e=[],t=new Map;for(const s of n){let o=t.get(s.accountId);o||(o={accountId:s.accountId,accountLabel:s.accountLabel,calendars:[]},t.set(s.accountId,o),e.push(s.accountId)),o.calendars.push(s)}return e.map(s=>t.get(s))}function d({calendars:n,visible:e,onToggle:t,onToggleAccount:s,touch:o,reveal:c,className:m}){const[g,N]=C.useState(new Set),E=l=>N(k=>{const p=new Set(k);return p.delete(l)||p.add(l),p});return a.jsx("div",{className:B("flex flex-col gap-3",m),children:q(n).map(l=>{const k=l.calendars.every(u=>e.has(u.id)),p=!g.has(l.accountId);return a.jsxs("section",{className:"flex flex-col",children:[a.jsxs("div",{className:"flex items-center gap-2 px-3 pb-1",children:[a.jsxs("button",{type:"button",onClick:()=>E(l.accountId),"aria-expanded":p,className:B("flex min-w-0 flex-1 items-center gap-1.5 rounded-md text-left text-xs font-label text-faint outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",o&&"min-h-11"),children:[p?a.jsx(O,{className:"size-3 shrink-0"}):a.jsx(V,{className:"size-3 shrink-0"}),a.jsx("span",{className:"truncate",children:l.accountLabel})]}),s&&a.jsx(L,{variant:"ghost",size:"xs",onClick:()=>s(l.accountId,!k),className:B("-my-1 -mr-2 text-faint",o&&"h-11"),children:k?"None":"All"})]}),p&&l.calendars.map(u=>a.jsx(D,{calendar:u,checked:e.has(u.id),touch:o,reveal:u.id===c,onToggle:()=>t(u.id)},u.id))]},l.accountId)})})}const F=n=>n?.scrollIntoView({block:"center"});function D({calendar:n,checked:e,touch:t,reveal:s,onToggle:o}){const c=C.useId(),m=n.sync==="paused",g=n.syncError??"";return a.jsxs("div",{ref:s?F:void 0,className:"flex flex-col",children:[a.jsxs("label",{htmlFor:c,className:B("flex cursor-pointer items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground",t?"min-h-11":"min-h-8"),children:[a.jsx(R,{id:c,checked:e,onCheckedChange:o,style:{"--c":j(n.color)},className:"border-(--c) data-checked:border-(--c) data-checked:bg-(--c) dark:data-checked:bg-(--c)"}),a.jsx("span",{className:"min-w-0 flex-1 truncate",children:n.name}),m&&a.jsx(P,{className:"size-3.5 shrink-0 text-faint","aria-hidden":!0}),g!==""&&a.jsx(H,{className:"size-3.5 shrink-0 text-destructive","aria-hidden":!0})]}),m&&a.jsx("span",{className:"sr-only",children:`${n.name}: ${A.Calendar}`}),g!==""&&a.jsx("p",{className:"px-3 pb-1 text-xs text-destructive",children:a.jsx("span",{className:"block pl-6.5",children:`Not refreshed: ${g}`})})]})}d.__docgenInfo={description:`The legend and the filter in one control, and always on screen. A calendar's
colour means nothing unless the thing that names the colour is visible at the
same time as the grid, so this never collapses into a popover or a settings
page — turning a calendar off is a first-class move, not a preference.

An account folds shut behind its own caret, the way a mailbox account folds in
the nav. Folding is not filtering: a closed account's calendars stay on the
grid, and the tick that takes them off is the one under the caret.`,methods:[],displayName:"CalendarList",props:{calendars:{required:!0,tsType:{name:"Array",elements:[{name:"CalendarDescriptor"}],raw:"CalendarDescriptor[]"},description:""},visible:{required:!0,tsType:{name:"ReadonlySet",elements:[{name:"string"}],raw:"ReadonlySet<string>"},description:"Ids currently drawn on the grid. Anything absent is off."},onToggle:{required:!0,tsType:{name:"signature",type:"function",raw:"(calendarId: string) => void",signature:{arguments:[{type:{name:"string"},name:"calendarId"}],return:{name:"void"}}},description:""},onToggleAccount:{required:!1,tsType:{name:"signature",type:"function",raw:"(accountId: string, nextVisible: boolean) => void",signature:{arguments:[{type:{name:"string"},name:"accountId"},{type:{name:"boolean"},name:"nextVisible"}],return:{name:"void"}}},description:"Ticks or clears a whole account in one go."},touch:{required:!1,tsType:{name:"boolean"},description:"Grows every row to a thumb target."},reveal:{required:!1,tsType:{name:"string"},description:"The calendar to scroll into view as the list opens."},className:{required:!1,tsType:{name:"string"},description:""}}};const{expect:i,userEvent:I,within:h}=__STORYBOOK_MODULE_TEST__,fe={title:"Design System/Calendar/Calendar list",component:d,parameters:{layout:"padded",docs:{description:{component:`The legend and the filter are the same control, and it never leaves the
screen. Hiding it in a popover would mean reading a coloured grid with the
key in another room.`}}},decorators:[n=>a.jsx("div",{className:"max-w-60 rounded-lg border border-border bg-card py-2",children:a.jsx(n,{})})]},r=[{id:"c1",accountId:"a1",accountLabel:"Work",name:"Northwind",color:"cal-1"},{id:"c2",accountId:"a1",accountLabel:"Work",name:"On-call",color:"cal-4"},{id:"c3",accountId:"a2",accountLabel:"Personal",name:"Personal",color:"cal-2"},{id:"c4",accountId:"a2",accountLabel:"Personal",name:"Family",color:"cal-3"},{id:"c5",accountId:"a2",accountLabel:"Personal",name:"Travel",color:"cal-6"},{id:"c6",accountId:"a3",accountLabel:"Synthwave Forum",name:"Synth meetups",color:"cal-5"}],x={render:()=>{const[n,e]=C.useState(new Set(r.map(t=>t.id).filter(t=>t!=="c2")));return a.jsx(d,{calendars:r,visible:n,onToggle:t=>e(s=>{const o=new Set(s);return o.delete(t)||o.add(t),o}),onToggleAccount:(t,s)=>e(o=>{const c=new Set(o);for(const m of r)m.accountId===t&&(s?c.add(m.id):c.delete(m.id));return c})})}},y={render:()=>a.jsx(d,{calendars:r,visible:new Set(r.map(n=>n.id)),onToggle:()=>{},onToggleAccount:()=>{}}),play:async({canvasElement:n})=>{const e=h(n);await I.click(e.getByRole("button",{name:"Personal"})),await i(e.getAllByRole("checkbox")).toHaveLength(r.filter(t=>t.accountId!=="a2").length)}},v={render:()=>a.jsx(d,{calendars:r,visible:new Set,onToggle:()=>{}}),play:async({canvasElement:n})=>{const e=h(n);for(const t of e.getAllByRole("checkbox"))await i(t).not.toBeChecked();await i(e.getByText("Travel")).toBeVisible()}},w={render:()=>{const n=r.slice(0,1),[e,t]=C.useState(new Set([n[0].id]));return a.jsx(d,{calendars:n,visible:e,onToggle:s=>t(o=>{const c=new Set(o);return c.delete(s)||c.add(s),c})})},play:async({canvasElement:n})=>{const e=h(n),t=e.getByRole("checkbox",{name:"Northwind"});await i(t).toBeChecked(),await I.click(e.getByText("Northwind")),await i(t).not.toBeChecked()}},f={render:()=>{const n=r.map(e=>e.id==="c1"?{...e,sync:"paused"}:e);return a.jsx(d,{calendars:n,visible:new Set(r.map(e=>e.id)),onToggle:()=>{},onToggleAccount:()=>{}})},play:async({canvasElement:n})=>{const e=h(n);await i(e.getByRole("checkbox",{name:"Northwind"})).toBeChecked(),await i(e.getByText("Northwind: calendar sync off")).toBeInTheDocument()}},b={render:()=>{const n=r.map(e=>e.id==="c5"?{...e,name:"Harbour rota",readOnly:!0,syncError:"the feed answered HTTP 404"}:e);return a.jsx(d,{calendars:n,visible:new Set(r.map(e=>e.id)),onToggle:()=>{},onToggleAccount:()=>{}})},play:async({canvasElement:n})=>{const e=h(n);await i(e.getByRole("checkbox",{name:"Harbour rota"})).toBeChecked(),await i(e.getByText("Not refreshed: the feed answered HTTP 404")).toBeVisible()}},T={render:()=>a.jsx("div",{"data-testid":"list",className:"h-24 overflow-y-auto",children:a.jsx(d,{calendars:r,visible:new Set(r.map(n=>n.id)),reveal:"c5",onToggle:()=>{}})}),play:async({canvasElement:n})=>{const e=h(n),t=e.getByTestId("list").getBoundingClientRect(),s=e.getByText("Travel").getBoundingClientRect();await i(s.top).toBeGreaterThanOrEqual(t.top),await i(s.bottom).toBeLessThanOrEqual(t.bottom)}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [visible, setVisible] = useState(new Set(calendars.map(c => c.id).filter(id => id !== "c2")));
    return <CalendarList calendars={calendars} visible={visible} onToggle={id => setVisible(prev => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    })} onToggleAccount={(accountId, nextVisible) => setVisible(prev => {
      const next = new Set(prev);
      for (const calendar of calendars) {
        if (calendar.accountId !== accountId) continue;
        if (nextVisible) next.add(calendar.id);else next.delete(calendar.id);
      }
      return next;
    })} />;
  }
}`,...x.parameters?.docs?.source},description:{story:"Ticking a calendar off is a first-class move, so it takes one click.",...x.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <CalendarList calendars={calendars} visible={new Set(calendars.map(c => c.id))} onToggle={() => {}} onToggleAccount={() => {}} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Personal"
    }));
    await expect(canvas.getAllByRole("checkbox")).toHaveLength(calendars.filter(c => c.accountId !== "a2").length);
  }
}`,...y.parameters?.docs?.source},description:{story:`An account folded shut. Its calendars are still on the grid — the caret hides
rows, the tick hides events, and the two are not the same thing.`,...y.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: () => <CalendarList calendars={calendars} visible={new Set()} onToggle={() => {}} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    for (const box of canvas.getAllByRole("checkbox")) {
      await expect(box).not.toBeChecked();
    }
    await expect(canvas.getByText("Travel")).toBeVisible();
  }
}`,...v.parameters?.docs?.source},description:{story:"Everything off: an unticked calendar keeps its swatch outline, so the key survives.",...v.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => {
    const only = calendars.slice(0, 1);
    const [visible, setVisible] = useState(new Set([only[0].id]));
    return <CalendarList calendars={only} visible={visible} onToggle={id => setVisible(prev => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    })} />;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const northwind = canvas.getByRole("checkbox", {
      name: "Northwind"
    });
    await expect(northwind).toBeChecked();
    await userEvent.click(canvas.getByText("Northwind"));
    await expect(northwind).not.toBeChecked();
  }
}`,...w.parameters?.docs?.source},description:{story:`One account with one calendar in it, which is what a new install looks like.
The control is still the legend, so it stays on screen: a grid whose single
colour is unexplained is no more readable than one with six.`,...w.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  render: () => {
    const paused = calendars.map(calendar => calendar.id === "c1" ? {
      ...calendar,
      sync: "paused" as const
    } : calendar);
    return <CalendarList calendars={paused} visible={new Set(calendars.map(c => c.id))} onToggle={() => {}} onToggleAccount={() => {}} />;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("checkbox", {
      name: "Northwind"
    })).toBeChecked();
    await expect(canvas.getByText("Northwind: calendar sync off")).toBeInTheDocument();
  }
}`,...f.parameters?.docs?.source},description:{story:`A paused provider calendar. Sync stopped; the calendar is still listed, still
coloured and still tickable, so the pause icon is decoration and the words
that carry it sit beside the row rather than inside the tick's name.`,...f.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => {
    const failing = calendars.map(calendar => calendar.id === "c5" ? {
      ...calendar,
      name: "Harbour rota",
      readOnly: true,
      syncError: "the feed answered HTTP 404"
    } : calendar);
    return <CalendarList calendars={failing} visible={new Set(calendars.map(c => c.id))} onToggle={() => {}} onToggleAccount={() => {}} />;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("checkbox", {
      name: "Harbour rota"
    })).toBeChecked();
    await expect(canvas.getByText("Not refreshed: the feed answered HTTP 404")).toBeVisible();
  }
}`,...b.parameters?.docs?.source},description:{story:`A subscribed calendar whose feed stopped answering. Its stored events stay
on the grid, and the reason sits under the row in words, because an icon
alone reads as decoration.`,...b.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: () => <div data-testid="list" className="h-24 overflow-y-auto">
            <CalendarList calendars={calendars} visible={new Set(calendars.map(c => c.id))} reveal="c5" onToggle={() => {}} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByTestId("list").getBoundingClientRect();
    const row = canvas.getByText("Travel").getBoundingClientRect();
    await expect(row.top).toBeGreaterThanOrEqual(list.top);
    await expect(row.bottom).toBeLessThanOrEqual(list.bottom);
  }
}`,...T.parameters?.docs?.source},description:{story:"Opened on a calendar further down, such as the one just added.",...T.parameters?.docs?.description}}};const be=["Interactive","AccountFolded","AllHidden","SingleCalendar","Paused","SubscriptionFailed","Reveal"];export{y as AccountFolded,v as AllHidden,x as Interactive,f as Paused,T as Reveal,w as SingleCalendar,b as SubscriptionFailed,be as __namedExportsOrder,fe as default};
