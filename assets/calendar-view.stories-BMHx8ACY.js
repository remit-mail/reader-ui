import{j as p,r as G}from"./iframe-CupnK-LR.js";import{c as q}from"./clock-CMIO-D7V.js";import{C as J,a as P,b as K,E as U,s as X,f as z}from"./calendar-view-fpeM_cac.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./menu-DhC0pLJ0.js";import"./createLucideIcon-DFQQEYhr.js";import"./chevron-right-oASp2gMu.js";import"./chevron-down-O21KVgeM.js";import"./globe-BLbXrCQc.js";import"./mail-DfVncj5I.js";import"./repeat-Bi3aTNPE.js";import"./triangle-alert-DZtnsUo5.js";import"./calendar-color-B3b52UcH.js";import"./calendar-range-z7Cy7o0V.js";import"./badge-BS4pm0_1.js";import"./tooltip-BgcUNpFB.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./safePolygon-DR6j7AzV.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./store-BXstjXp3.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./scrollEdges-P7OyAcRq.js";import"./clamp-DyuOe9kr.js";import"./calendar-BEjoeIRa.js";import"./popover-C32Zh1hS.js";import"./dropdown-menu-By3CdKIy.js";import"./check-DbeHJhw9.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./useCompositeItem-B0qzefNb.js";import"./inertValue-C8JTnffY.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";import"./plus-D9iBd2RS.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./useLabelableId-D3YjW1W8.js";const Q=["cal-1","cal-2","cal-3","cal-4","cal-5","cal-6"],{expect:a,fireEvent:ee,fn:u,userEvent:m,within:s}=__STORYBOOK_MODULE_TEST__,it={title:"Design System/Calendar/Calendar view",parameters:{layout:"fullscreen"}},o="2026-06-10",i=(n,e,t,c,d={})=>({id:n,calendarId:e,title:n,start:t,end:c,allDay:!t.includes("T"),location:"",notes:"",attendees:[],myRsvp:"accepted",threadId:"",threadSubject:"",timeZone:"UTC",zoneCertainty:"explicit",recurrenceRule:"",seriesId:"",seriesException:!1,status:"confirmed",...d}),I=[i("Offsite","c2","2026-06-11","2026-06-13"),i("Standup","c1",`${o}T09:00:00Z`,`${o}T09:15:00Z`,{recurrenceRule:"Every weekday"}),i("Roadmap review","c1",`${o}T10:00:00Z`,`${o}T11:30:00Z`,{location:"Room Zuid",threadId:"thread"}),i("Dentist","c3",`${o}T10:30:00Z`,`${o}T11:15:00Z`),i("Budget","c4","2026-06-09T13:00:00Z","2026-06-09T14:00:00Z",{myRsvp:"tentative"}),i("Tour","c5","2026-06-12T15:00:00Z","2026-06-12T16:30:00Z",{myRsvp:"declined"}),i("Call","c6","2026-06-08T16:00:00Z","2026-06-08T17:00:00Z",{zoneCertainty:"ambiguous"})],O=[{calendarTaskId:"task",calendarId:"c3",title:"Send the numbers",due:`${o}T15:00:00Z`,allDay:!1,completed:!1}],W={c1:"cal-1",c2:"cal-2",c3:"cal-3",c4:"cal-4",c5:"cal-5",c6:"cal-6"},L=[["c1","Work"],["c2","Team"],["c3","Home"],["c4","Finance"],["c5","Trips"],["c6","Clients"]].map(([n,e],t)=>({id:n,name:e,accountId:"account",accountLabel:"Account",color:Q[t]})),te={range:X(o,780,840),title:"",unsaved:!1,inForm:!0},ne=z(o,[{from:540,to:720}]),v=()=>{};function N({initial:n}){const[e,t]=G.useState(n);return p.jsxs(P,{className:"h-dvh",view:e,onChangeView:t,date:o,timeZone:"UTC",events:I,tasks:e==="agenda"?void 0:O,free:e==="agenda"?ne:void 0,draft:e==="week"?te:void 0,colorByCalendarId:W,calendars:L,onSelectEvent:v,onPickRange:v,onOpenDay:()=>t("day"),children:[p.jsx(K,{weekNumber:24,onPrev:v,onNext:v,onToday:v}),p.jsx(U,{})]})}const k={render:()=>p.jsx(N,{initial:"week"})},$={render:()=>p.jsx(N,{initial:"month"})},Y={render:()=>p.jsx(N,{initial:"year"})},H={render:()=>p.jsx(N,{initial:"agenda"})},M={render:()=>p.jsx(J,{mode:"single",ISOWeek:!0,showWeekNumber:!0,defaultMonth:new Date(2026,5,10),selected:new Date(2026,5,10),className:"m-4"})},r={onMoveEvent:u(),onPickRange:u(),onClickSlot:u(),onSelectEvent:u(),onSelectTask:u(),onToggleTask:u(),onOpenDay:u(),onChangeView:u()},l=(n,e,t=[],c={})=>({tags:["!dev"],render:()=>p.jsx(P,{className:"h-dvh",view:n,date:e,timeZone:"Europe/Amsterdam",events:t,tasks:O,colorByCalendarId:W,calendars:L,canMove:()=>!0,...c,...r})}),g=n=>{const{left:e,top:t,width:c,height:d}=n.getBoundingClientRect();return{clientX:e+c/2,clientY:t+d/2}},j=1,h=(n,e,t,c=j)=>ee(n,new PointerEvent(e,{...t,bubbles:!0,cancelable:!0,detail:1,isPrimary:!0,pointerId:c,pointerType:c===j?"mouse":"touch"})),y=async(n,e)=>{const t=g(n),c={clientX:t.clientX+e.x,clientY:t.clientY+e.y};await h(n,"pointerdown",t),await h(n,"pointermove",c),await h(n,"pointerup",c)},T={...l("week",o),beforeEach:q(`${o}T21:10:00Z`),play:async({canvasElement:n})=>{const e=a.objectContaining({date:o,startTime:"23:30",endDate:"2026-06-11",endTime:"00:00"}),t=s(n),c=t.getByRole("group",{name:/10 June/}),{left:d,top:w,width:F,height:_}=c.getBoundingClientRect();await h(c,"click",{clientX:d+F/2,clientY:w+_*23.5/24}),await a(r.onClickSlot.mock.calls).toEqual([[e]]),t.getByRole("application",{name:"Time grid"}).focus(),await m.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}"),await a(r.onPickRange.mock.calls).toEqual([[e]])}},E={...l("week",o),play:async({canvasElement:n})=>{s(n).getByRole("application",{name:"Time grid"}).focus(),await m.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}{Enter}"),await a(r.onPickRange.mock.calls).toEqual([[a.objectContaining({date:"2026-06-09",startTime:a.stringMatching(/:15$/),allDay:!1})]])}},b={...l("day","2026-10-25",[i("Brunch","c1","2026-10-25T10:00:00Z","2026-10-25T11:00:00Z"),i("Night train","c2","2026-10-25T22:00:00Z","2026-10-25T23:00:00Z")]),play:async({canvasElement:n})=>{const e=s(n),t=e.getByRole("group",{name:/25 October/}),c=d=>{const w=e.getByRole("button",{name:d});return Math.round((w.getBoundingClientRect().top-t.getBoundingClientRect().top)/64)};await a(c(/^Brunch, 11:00/)).toBe(11),await a(c(/^Night train, 23:00/)).toBe(23),await y(t,{x:0,y:64}),e.getByRole("application",{name:"Time grid"}).focus(),await m.keyboard("{ArrowDown>100/}"),await a(n.querySelector("[data-slot=event-calendar-slot-draft]")).toBeVisible(),await m.keyboard("{Enter}"),await a(r.onPickRange.mock.calls).toEqual([[a.objectContaining({startTime:"12:00",endTime:"13:00"})],[a.objectContaining({startTime:"23:45",endTime:"00:00"})]])}},B={...l("week",o),play:async({canvasElement:n})=>{s(n).getByRole("checkbox",{name:"Send the numbers"}).focus(),await m.keyboard(" "),await a(r.onToggleTask.mock.calls).toEqual([["task"]]),await a(r.onSelectTask).not.toHaveBeenCalled()}},x={...l("month",o,Array.from({length:12},(n,e)=>i(`Away ${e}`,"c1",o,"2026-06-11"))),play:async({canvasElement:n})=>{await m.click(s(n).getByRole("button",{name:/more/}));const t=s(await s(document.body).findByRole("dialog")).getByRole("checkbox",{name:"Send the numbers"});await y(t,{x:0,y:150}),await a(r.onPickRange).not.toHaveBeenCalled(),await m.click(t),await a(r.onToggleTask.mock.calls).toEqual([["task"]])}},R={...l("week",o,I),play:async({canvasElement:n})=>{const e=s(n).getByRole("button",{name:/^Budget,/}),t=7;await y(e,{x:0,y:64}),await h(e,"click",g(e),t),await a(r.onSelectEvent).toHaveBeenCalledTimes(1),await h(e,"pointerdown",g(e),t),await h(e,"click",g(e)),await a(r.onSelectEvent).toHaveBeenCalledTimes(1),await h(e,"click",g(e)),await a(r.onSelectEvent).toHaveBeenCalledTimes(2)}},C={...l("week",o,I),play:async({canvasElement:n})=>{const t=s(n).getByRole("button",{name:/^Budget,/}),c=n.querySelector("[data-slot=event-calendar-all-day-cell]");if(!c)throw new Error("the week has no all-day lane");await y(t,{x:0,y:g(c).clientY-g(t).clientY}),await a(r.onMoveEvent).not.toHaveBeenCalled(),await y(t,{x:0,y:64}),await a(r.onMoveEvent.mock.calls).toEqual([["Budget",a.objectContaining({startTime:"16:00",endTime:"17:00"})]])}},D={...l("month","2026-03-28",[i("Fair","c2","2026-03-28","2026-03-30")]),play:async({canvasElement:n})=>{const e=s(n),t=c=>g(e.getByRole("gridcell",{name:new RegExp(c)}));await y(e.getByRole("button",{name:/^Fair,/}),{x:0,y:t("21 March").clientY-t("28 March").clientY}),await a(r.onMoveEvent.mock.calls).toEqual([["Fair",a.objectContaining({date:"2026-03-21",endDate:"2026-03-22"})]])}},A={...l("year",o),play:async({canvasElement:n})=>{await m.click(s(n).getByRole("button",{name:/Wednesday.*June 10.*2026|Wednesday 10 June 2026/})),await a(r.onOpenDay.mock.calls).toEqual([[o]]),await a(r.onChangeView).not.toHaveBeenCalled()}},V=q(`${o}T09:41:00Z`),S={...l("agenda",o,[i("Interview","c1",`${o}T09:30:00Z`,`${o}T10:45:00Z`),i("Lunch","c3",`${o}T10:00:00Z`,`${o}T10:30:00Z`),i("Walk","c3",`${o}T12:00:00Z`,`${o}T13:00:00Z`,{location:"The park"}),i("Dinner","c3",`${o}T12:30:00Z`,`${o}T13:30:00Z`)],{booked:new Map([[o,165],["2026-06-12",480]]),freeIds:new Set(["Lunch"])}),beforeEach:V,play:async({canvasElement:n})=>{const e=s(n),t=d=>e.getByRole("button",{name:d});await a(t(/^Interview,/)).toHaveAccessibleDescription(/Interview\s*Now\s*Work$/),await a(t(/^Lunch,/)).toHaveAccessibleDescription(/Lunch\s*Next in 19m\s*Home$/),await a(t(/^Walk,/)).toHaveAccessibleDescription(/Walk\s*Clash\s*Home · The park$/),await a(t(/^Dinner,/)).toHaveAccessibleDescription(/Dinner\s*Clash\s*Home$/);const c=e.getByRole("heading",{level:3});await a(c).toHaveTextContent(/2h 45m booked/),await a(c).toHaveTextContent(new Date(o).toLocaleDateString(void 0,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})),await a(c.getBoundingClientRect().right).toBe(n.getBoundingClientRect().right),await a(e.getByText("8h booked, not shown here")).toBeVisible(),await a(t(/Nothing booked$/)).toBeVisible(),await m.click(t(/27 days with nothing booked$/)),await a(r.onPickRange.mock.calls).toEqual([[a.objectContaining({date:"2026-06-13",startTime:"10:00",endTime:"11:00"})]])}},f={...l("agenda","2026-09-01"),play:async({canvasElement:n})=>{await m.click(s(n).getByRole("button",{name:/30 days with nothing booked$/})),await a(r.onPickRange.mock.calls).toEqual([[a.objectContaining({date:"2026-09-01",startTime:"10:00"})]])}},Z={...l("day",o),beforeEach:V,play:async({canvasElement:n})=>{const e=n.querySelector("[data-slot=event-calendar-time-gutter]"),t=e?.closest("[data-slot=scroll-area-viewport]");if(!e||!t)throw new Error("the day has no hours");const c=t.getBoundingClientRect().top;await a(t.scrollTop).toBeGreaterThan(0);const d=s(e).getAllByText(/^\d\d:00$/).map(w=>w.getBoundingClientRect()).filter(w=>w.top<c&&w.bottom>c);await a(d).toHaveLength(0)}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <Shown initial="week" />
}`,...k.parameters?.docs?.source},description:{story:"Every calendar colour, a draft, a task and each answer to an invitation.",...k.parameters?.docs?.description}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  render: () => <Shown initial="month" />
}`,...$.parameters?.docs?.source}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  render: () => <Shown initial="year" />
}`,...Y.parameters?.docs?.source}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  render: () => <Shown initial="agenda" />
}`,...H.parameters?.docs?.source}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  render: () => <Calendar mode="single" ISOWeek showWeekNumber defaultMonth={new Date(2026, 5, 10)} selected={new Date(2026, 5, 10)} className="m-4" />
}`,...M.parameters?.docs?.source}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  ...recorded("week", DAY),
  beforeEach: clockAt(\`\${DAY}T21:10:00Z\`),
  play: async ({
    canvasElement
  }) => {
    const lateEvening = expect.objectContaining({
      date: DAY,
      startTime: "23:30",
      endDate: "2026-06-11",
      endTime: "00:00"
    });
    const canvas = within(canvasElement);
    const column = canvas.getByRole("group", {
      name: /10 June/
    });
    const {
      left,
      top,
      width,
      height
    } = column.getBoundingClientRect();
    await send(column, "click", {
      clientX: left + width / 2,
      clientY: top + height * 23.5 / 24
    });
    await expect(calls.onClickSlot.mock.calls).toEqual([[lateEvening]]);
    canvas.getByRole("application", {
      name: "Time grid"
    }).focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");
    await expect(calls.onPickRange.mock.calls).toEqual([[lateEvening]]);
  }
}`,...T.parameters?.docs?.source},description:{story:`The last hour keeps the start it is given and ends at midnight. It stays above
the stories that press or drag: the calendar ignores the click after one, and
remembers it from one story to the next.`,...T.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  ...recorded("week", DAY),
  play: async ({
    canvasElement
  }) => {
    within(canvasElement).getByRole("application", {
      name: "Time grid"
    }).focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}{Enter}");
    await expect(calls.onPickRange.mock.calls).toEqual([[expect.objectContaining({
      date: "2026-06-09",
      startTime: expect.stringMatching(/:15$/),
      allDay: false
    })]]);
  }
}`,...E.parameters?.docs?.source},description:{story:"The arrows walk the empty slots and Enter picks one, as a drag does.",...E.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  ...recorded("day", "2026-10-25", [event("Brunch", "c1", "2026-10-25T10:00:00Z", "2026-10-25T11:00:00Z"), event("Night train", "c2", "2026-10-25T22:00:00Z", "2026-10-25T23:00:00Z")]),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const column = canvas.getByRole("group", {
      name: /25 October/
    });
    const lines = (name: RegExp) => {
      const block = canvas.getByRole("button", {
        name
      });
      return Math.round((block.getBoundingClientRect().top - column.getBoundingClientRect().top) / 64);
    };
    await expect(lines(/^Brunch, 11:00/)).toBe(11);
    await expect(lines(/^Night train, 23:00/)).toBe(23);
    await drag(column, {
      x: 0,
      y: 64
    });
    canvas.getByRole("application", {
      name: "Time grid"
    }).focus();
    await userEvent.keyboard("{ArrowDown>100/}");
    await expect(canvasElement.querySelector("[data-slot=event-calendar-slot-draft]")).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(calls.onPickRange.mock.calls).toEqual([[expect.objectContaining({
      startTime: "12:00",
      endTime: "13:00"
    })], [expect.objectContaining({
      startTime: "23:45",
      endTime: "00:00"
    })]]);
  }
}`,...b.parameters?.docs?.source},description:{story:"The clocks go back on this day, and every hour is still on its own line.",...b.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  ...recorded("week", DAY),
  play: async ({
    canvasElement
  }) => {
    within(canvasElement).getByRole("checkbox", {
      name: "Send the numbers"
    }).focus();
    await userEvent.keyboard(" ");
    await expect(calls.onToggleTask.mock.calls).toEqual([["task"]]);
    await expect(calls.onSelectTask).not.toHaveBeenCalled();
  }
}`,...B.parameters?.docs?.source},description:{story:"A task is completed from the keyboard without opening it.",...B.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  ...recorded("month", DAY, Array.from({
    length: 12
  }, (_, i) => event(\`Away \${i}\`, "c1", DAY, "2026-06-11"))),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /more/
    }));
    const more = within(await within(document.body).findByRole("dialog"));
    const tick = more.getByRole("checkbox", {
      name: "Send the numbers"
    });
    await drag(tick, {
      x: 0,
      y: 150
    });
    await expect(calls.onPickRange).not.toHaveBeenCalled();
    await userEvent.click(tick);
    await expect(calls.onToggleTask.mock.calls).toEqual([["task"]]);
  }
}`,...x.parameters?.docs?.source},description:{story:'A press on a checkbox in the "+N more" list never drags out a new event.',...x.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  ...recorded("week", DAY, EVENTS),
  play: async ({
    canvasElement
  }) => {
    const chip = within(canvasElement).getByRole("button", {
      name: /^Budget,/
    });
    const FINGER = 7;
    await drag(chip, {
      x: 0,
      y: 64
    });
    await send(chip, "click", centre(chip), FINGER);
    await expect(calls.onSelectEvent).toHaveBeenCalledTimes(1);
    await send(chip, "pointerdown", centre(chip), FINGER);
    await send(chip, "click", centre(chip));
    await expect(calls.onSelectEvent).toHaveBeenCalledTimes(1);
    await send(chip, "click", centre(chip));
    await expect(calls.onSelectEvent).toHaveBeenCalledTimes(2);
  }
}`,...R.parameters?.docs?.source},description:{story:"The click that ends a drag opens nothing; every other click still does.",...R.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  ...recorded("week", DAY, EVENTS),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const chip = canvas.getByRole("button", {
      name: /^Budget,/
    });
    const lane = canvasElement.querySelector("[data-slot=event-calendar-all-day-cell]");
    if (!lane) throw new Error("the week has no all-day lane");
    await drag(chip, {
      x: 0,
      y: centre(lane).clientY - centre(chip).clientY
    });
    await expect(calls.onMoveEvent).not.toHaveBeenCalled();
    await drag(chip, {
      x: 0,
      y: 64
    });
    await expect(calls.onMoveEvent.mock.calls).toEqual([["Budget", expect.objectContaining({
      startTime: "16:00",
      endTime: "17:00"
    })]]);
  }
}`,...C.parameters?.docs?.source},description:{story:"A timed event let go over the all-day lane stays what it was.",...C.parameters?.docs?.description}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  ...recorded("month", "2026-03-28", [event("Fair", "c2", "2026-03-28", "2026-03-30")]),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const cell = (name: string) => centre(canvas.getByRole("gridcell", {
      name: new RegExp(name)
    }));
    await drag(canvas.getByRole("button", {
      name: /^Fair,/
    }), {
      x: 0,
      y: cell("21 March").clientY - cell("28 March").clientY
    });
    await expect(calls.onMoveEvent.mock.calls).toEqual([["Fair", expect.objectContaining({
      date: "2026-03-21",
      endDate: "2026-03-22"
    })]]);
  }
}`,...D.parameters?.docs?.source},description:{story:"Two days stay two days when they leave the weekend the clocks change on.",...D.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  ...recorded("year", DAY),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /Wednesday.*June 10.*2026|Wednesday 10 June 2026/
    }));
    await expect(calls.onOpenDay.mock.calls).toEqual([[DAY]]);
    await expect(calls.onChangeView).not.toHaveBeenCalled();
  }
}`,...A.parameters?.docs?.source},description:{story:"A day in the year is one move: the day view on that date.",...A.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  ...recorded("agenda", DAY, [event("Interview", "c1", \`\${DAY}T09:30:00Z\`, \`\${DAY}T10:45:00Z\`), event("Lunch", "c3", \`\${DAY}T10:00:00Z\`, \`\${DAY}T10:30:00Z\`), event("Walk", "c3", \`\${DAY}T12:00:00Z\`, \`\${DAY}T13:00:00Z\`, {
    location: "The park"
  }), event("Dinner", "c3", \`\${DAY}T12:30:00Z\`, \`\${DAY}T13:30:00Z\`)], {
    booked: new Map([[DAY, 165], ["2026-06-12", 480]]),
    freeIds: new Set(["Lunch"])
  }),
  beforeEach: beforeNoon,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const row = (name: RegExp) => canvas.getByRole("button", {
      name
    });
    await expect(row(/^Interview,/)).toHaveAccessibleDescription(/Interview\\s*Now\\s*Work$/);
    await expect(row(/^Lunch,/)).toHaveAccessibleDescription(/Lunch\\s*Next in 19m\\s*Home$/);
    await expect(row(/^Walk,/)).toHaveAccessibleDescription(/Walk\\s*Clash\\s*Home · The park$/);
    await expect(row(/^Dinner,/)).toHaveAccessibleDescription(/Dinner\\s*Clash\\s*Home$/);
    const bar = canvas.getByRole("heading", {
      level: 3
    });
    await expect(bar).toHaveTextContent(/2h 45m booked/);
    await expect(bar).toHaveTextContent(new Date(DAY).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    }));
    await expect(bar.getBoundingClientRect().right).toBe(canvasElement.getBoundingClientRect().right);
    await expect(canvas.getByText("8h booked, not shown here")).toBeVisible();
    await expect(row(/Nothing booked$/)).toBeVisible();
    await userEvent.click(row(/27 days with nothing booked$/));
    await expect(calls.onPickRange.mock.calls).toEqual([[expect.objectContaining({
      date: "2026-06-13",
      startTime: "10:00",
      endTime: "11:00"
    })]]);
  }
}`,...S.parameters?.docs?.source},description:{story:"What is on now, what comes next, what clashes, whose it is and what is booked.",...S.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  ...recorded("agenda", "2026-09-01"),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /30 days with nothing booked$/
    }));
    await expect(calls.onPickRange.mock.calls).toEqual([[expect.objectContaining({
      date: "2026-09-01",
      startTime: "10:00"
    })]]);
  }
}`,...f.parameters?.docs?.source},description:{story:"An agenda without a single entry is still a place to start one.",...f.parameters?.docs?.description}}};Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  ...recorded("day", DAY),
  beforeEach: beforeNoon,
  play: async ({
    canvasElement
  }) => {
    const gutter = canvasElement.querySelector("[data-slot=event-calendar-time-gutter]");
    const viewport = gutter?.closest("[data-slot=scroll-area-viewport]");
    if (!gutter || !viewport) throw new Error("the day has no hours");
    const top = viewport.getBoundingClientRect().top;
    await expect(viewport.scrollTop).toBeGreaterThan(0);
    const cut = within(gutter as HTMLElement).getAllByText(/^\\d\\d:00$/).map(label => label.getBoundingClientRect()).filter(label => label.top < top && label.bottom > top);
    await expect(cut).toHaveLength(0);
  }
}`,...Z.parameters?.docs?.source},description:{story:"Opened on today, the day never starts halfway through an hour's label.",...Z.parameters?.docs?.description}}};const st=["Week","Month","Year","Agenda","MonthPicker","LastHour","SlotPickedByKeyboard","ClocksGoBack","TaskTickedByKeyboard","TaskPressedInMore","DragClickIgnored","DropRefused","DaysMovedOffClockChange","DayPickedInYear","AgendaOfToday","AgendaAllEmpty","TopHourWhole"];export{H as Agenda,f as AgendaAllEmpty,S as AgendaOfToday,b as ClocksGoBack,A as DayPickedInYear,D as DaysMovedOffClockChange,R as DragClickIgnored,C as DropRefused,T as LastHour,$ as Month,M as MonthPicker,E as SlotPickedByKeyboard,x as TaskPressedInMore,B as TaskTickedByKeyboard,Z as TopHourWhole,k as Week,Y as Year,st as __namedExportsOrder,it as default};
