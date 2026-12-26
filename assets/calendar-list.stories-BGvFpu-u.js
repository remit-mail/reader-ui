import{j as r,r as b}from"./iframe-CupnK-LR.js";import{C as c}from"./calendar-list-C41lskvB.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-O21KVgeM.js";import"./createLucideIcon-DFQQEYhr.js";import"./chevron-right-oASp2gMu.js";import"./circle-pause-272EKFbf.js";import"./triangle-alert-DZtnsUo5.js";import"./calendar-color-B3b52UcH.js";import"./cn-9uPUWyqs.js";import"./account-service-choice-BSrmX6Jm.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useControlled-B6t5pF-q.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";const{expect:o,userEvent:x,within:l}=__STORYBOOK_MODULE_TEST__,te={title:"Design System/Calendar/Calendar list",component:c,parameters:{layout:"padded",docs:{description:{component:`The legend and the filter are the same control, and it never leaves the
screen. Hiding it in a popover would mean reading a coloured grid with the
key in another room.`}}},decorators:[n=>r.jsx("div",{className:"max-w-60 rounded-lg border border-border bg-card py-2",children:r.jsx(n,{})})]},a=[{id:"c1",accountId:"a1",accountLabel:"Work",name:"Northwind",color:"cal-1"},{id:"c2",accountId:"a1",accountLabel:"Work",name:"On-call",color:"cal-4"},{id:"c3",accountId:"a2",accountLabel:"Personal",name:"Personal",color:"cal-2"},{id:"c4",accountId:"a2",accountLabel:"Personal",name:"Family",color:"cal-3"},{id:"c5",accountId:"a2",accountLabel:"Personal",name:"Travel",color:"cal-6"},{id:"c6",accountId:"a3",accountLabel:"Synthwave Forum",name:"Synth meetups",color:"cal-5"}],p={render:()=>{const[n,e]=b.useState(new Set(a.map(t=>t.id).filter(t=>t!=="c2")));return r.jsx(c,{calendars:a,visible:n,onToggle:t=>e(s=>{const i=new Set(s);return i.delete(t)||i.add(t),i}),onToggleAccount:(t,s)=>e(i=>{const d=new Set(i);for(const y of a)y.accountId===t&&(s?d.add(y.id):d.delete(y.id));return d})})}},m={render:()=>r.jsx(c,{calendars:a,visible:new Set(a.map(n=>n.id)),onToggle:()=>{},onToggleAccount:()=>{}}),play:async({canvasElement:n})=>{const e=l(n);await x.click(e.getByRole("button",{name:"Personal"})),await o(e.getAllByRole("checkbox")).toHaveLength(a.filter(t=>t.accountId!=="a2").length)}},u={render:()=>r.jsx(c,{calendars:a,visible:new Set,onToggle:()=>{}}),play:async({canvasElement:n})=>{const e=l(n);for(const t of e.getAllByRole("checkbox"))await o(t).not.toBeChecked();await o(e.getByText("Travel")).toBeVisible()}},g={render:()=>{const n=a.slice(0,1),[e,t]=b.useState(new Set([n[0].id]));return r.jsx(c,{calendars:n,visible:e,onToggle:s=>t(i=>{const d=new Set(i);return d.delete(s)||d.add(s),d})})},play:async({canvasElement:n})=>{const e=l(n),t=e.getByRole("checkbox",{name:"Northwind"});await o(t).toBeChecked(),await x.click(e.getByText("Northwind")),await o(t).not.toBeChecked()}},h={render:()=>{const n=a.map(e=>e.id==="c1"?{...e,sync:"paused"}:e);return r.jsx(c,{calendars:n,visible:new Set(a.map(e=>e.id)),onToggle:()=>{},onToggleAccount:()=>{}})},play:async({canvasElement:n})=>{const e=l(n);await o(e.getByRole("checkbox",{name:"Northwind"})).toBeChecked(),await o(e.getByText("Northwind: calendar sync off")).toBeInTheDocument()}},w={render:()=>{const n=a.map(e=>e.id==="c5"?{...e,name:"Harbour rota",readOnly:!0,syncError:"the feed answered HTTP 404"}:e);return r.jsx(c,{calendars:n,visible:new Set(a.map(e=>e.id)),onToggle:()=>{},onToggleAccount:()=>{}})},play:async({canvasElement:n})=>{const e=l(n);await o(e.getByRole("checkbox",{name:"Harbour rota"})).toBeChecked(),await o(e.getByText("Not refreshed: the feed answered HTTP 404")).toBeVisible()}},v={render:()=>r.jsx("div",{"data-testid":"list",className:"h-24 overflow-y-auto",children:r.jsx(c,{calendars:a,visible:new Set(a.map(n=>n.id)),reveal:"c5",onToggle:()=>{}})}),play:async({canvasElement:n})=>{const e=l(n),t=e.getByTestId("list").getBoundingClientRect(),s=e.getByText("Travel").getBoundingClientRect();await o(s.top).toBeGreaterThanOrEqual(t.top),await o(s.bottom).toBeLessThanOrEqual(t.bottom)}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source},description:{story:"Ticking a calendar off is a first-class move, so it takes one click.",...p.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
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
}`,...m.parameters?.docs?.source},description:{story:`An account folded shut. Its calendars are still on the grid — the caret hides
rows, the tick hides events, and the two are not the same thing.`,...m.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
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
}`,...u.parameters?.docs?.source},description:{story:"Everything off: an unticked calendar keeps its swatch outline, so the key survives.",...u.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source},description:{story:`One account with one calendar in it, which is what a new install looks like.
The control is still the legend, so it stays on screen: a grid whose single
colour is unexplained is no more readable than one with six.`,...g.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source},description:{story:`A paused provider calendar. Sync stopped; the calendar is still listed, still
coloured and still tickable, so the pause icon is decoration and the words
that carry it sit beside the row rather than inside the tick's name.`,...h.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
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
}`,...w.parameters?.docs?.source},description:{story:`A subscribed calendar whose feed stopped answering. Its stored events stay
on the grid, and the reason sits under the row in words, because an icon
alone reads as decoration.`,...w.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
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
}`,...v.parameters?.docs?.source},description:{story:"Opened on a calendar further down, such as the one just added.",...v.parameters?.docs?.description}}};const ae=["Interactive","AccountFolded","AllHidden","SingleCalendar","Paused","SubscriptionFailed","Reveal"];export{m as AccountFolded,u as AllHidden,p as Interactive,h as Paused,v as Reveal,g as SingleCalendar,w as SubscriptionFailed,ae as __namedExportsOrder,te as default};
