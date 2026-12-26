import{r as A,j as r}from"./iframe-CupnK-LR.js";import{C as x}from"./calendar-invite-card-CUIx74Ia.js";import{d as O,k}from"./intelligence-calendar-fixtures-MHSjaoJ7.js";import"./preload-helper-PPVm8Dsz.js";import"./bell-off-HI6NVE6b.js";import"./createLucideIcon-DFQQEYhr.js";import"./calendar-BEjoeIRa.js";import"./check-DbeHJhw9.js";import"./clock-dlK01FE0.js";import"./map-pin--xDLZOMX.js";import"./trash-PLN4anYc.js";import"./x-B7EjNfBT.js";import"./calendar-color-B3b52UcH.js";import"./cn-9uPUWyqs.js";import"./calendar-clash-strip-K5eD3ucs.js";import"./triangle-alert-DZtnsUo5.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./calendar-parse-badge-CS_hikP-.js";import"./file-text-CH2L6TZi.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./rsvp-badge-ChtuYw-o.js";import"./minus-DX3fGSLu.js";const{expect:S,userEvent:B,within:E}=__STORYBOOK_MODULE_TEST__,le={title:"Design System/Calendar/Invite card",component:x,parameters:{layout:"padded",docs:{description:{component:`The invitation as the thing it is, rather than an attachment nobody opens.
What saying yes runs into is stated above the button, and the card says the
organiser hears nothing — this plan sends no reply at all.`}}},decorators:[a=>r.jsx("div",{className:"max-w-md",children:r.jsx(a,{})})]},j={onAdd:()=>{},onTentative:()=>{},onDecline:()=>{},onReopen:()=>{},onOfferOtherTimes:()=>{},onCheckAgain:()=>{}},e={invite:k,whenText:"Thursday 11 June, 14:00 – 15:00",calendarName:"Work",color:"cal-2",clashes:O,rsvp:"noReply",...j},I={...k,state:"superseded",sequence:1,evidence:"invite.ics · METHOD:REQUEST · SEQUENCE:1"},M={...k,state:"cancelled",sequence:2,evidence:"cancel.ics · METHOD:CANCEL · STATUS:CANCELLED"},i={args:e},c={args:{...e,clashes:[]}},d={args:{...e,clashes:"reading"}},p={args:{...e,clashes:"failed"}},N=a=>({id:a,label:`Busy ${a}`}),D=["09:00 – 09:30","10:00 – 10:30","11:00 – 11:30","12:00 – 12:30"].map(N),l={args:{...e,clashes:D}},T={Reading:"reading",Failed:"failed",Free:[],One:[N("14:00 – 15:00")],Several:D,"Long title":[N("14:00 – 15:00, a yearly review with every team of the company")]},m={tags:["!dev"],render:()=>{const[a,t]=A.useState("Reading");return r.jsxs(r.Fragment,{children:[Object.keys(T).map(s=>r.jsx("button",{type:"button",onClick:()=>t(s),children:s},s)),["w-72","w-88"].map(s=>r.jsx("div",{className:s,"data-testid":"card",children:r.jsx(x,{...e,clashes:T[a]})},s))]})},play:async({canvasElement:a})=>{const t=E(a),s=()=>t.getAllByTestId("card").flatMap(n=>E(n).getAllByRole("button")).filter(n=>n.textContent!=="Try again").map(n=>n.getBoundingClientRect().top),o=s();for(const n of Object.keys(T))await B.click(t.getByRole("button",{name:n})),await S(s()).toEqual(o)}},h={args:{...e,rsvp:"accepted"}},u={args:{...e,rsvp:"tentative"}},g={args:{...e,rsvp:"declined"}},v={args:{...e,rsvp:"declined",clashes:"failed"}},y={args:{...e,rsvp:"accepted",onReopen:void 0}},w={args:{...e,invite:{...k,state:"dismissed"}}},b={args:{...e,invite:I,onOpenNewer:()=>{}}},f={args:{...e,invite:M,rsvp:"accepted",onRemove:()=>{}}},C={args:{...e,touch:!0}},R={render:()=>{const[a,t]=A.useState("noReply"),[s,o]=A.useState(!1);return r.jsx(x,{...e,invite:{...k,state:s?"dismissed":"pending"},rsvp:a,onAdd:()=>t("accepted"),onTentative:()=>t("tentative"),onDecline:()=>t("declined"),mute:{sender:"Priya Natarajan",onMute:()=>o(!0)},onReopen:()=>{t("noReply"),o(!1)}})},play:async({canvasElement:a})=>{const t=E(a),s=n=>t.getByRole("button",{name:n}).getBoundingClientRect().top,o=s("Add to calendar");for(const n of["Add to calendar","Maybe","Decline","Stop offering invitations from Priya Natarajan"])await B.click(t.getByRole("button",{name:n})),await S(t.queryByText(/booked|clashes/)).toBeNull(),await S(s("Change")).toBe(o),await B.click(t.getByRole("button",{name:"Change"})),await S(s("Add to calendar")).toBe(o)}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: base
}`,...i.parameters?.docs?.source},description:{story:"The clash stated before the answer, which is the whole point of the card.",...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    clashes: []
  }
}`,...c.parameters?.docs?.source},description:{story:"The same invitation on an empty afternoon. Silence would read as unchecked.",...c.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    clashes: "reading"
  }
}`,...d.parameters?.docs?.source},description:{story:"The calendars are still being read, so the card can't say yet what it costs.",...d.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    clashes: "failed"
  }
}`,...p.parameters?.docs?.source},description:{story:"The calendars couldn't be checked, so the card doesn't call the time free.",...p.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    clashes: morning
  }
}`,...l.parameters?.docs?.source},description:{story:"More than a line holds: the sentence counts them, and the day lists them.",...l.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => {
    const [cost, setCost] = useState("Reading");
    return <>
                {Object.keys(costs).map(name => <button key={name} type="button" onClick={() => setCost(name)}>
                        {name}
                    </button>)}
                {["w-72", "w-88"].map(width => <div key={width} className={width} data-testid="card">
                        <CalendarInviteCard {...base} clashes={costs[cost]} />
                    </div>)}
            </>;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const places = () => canvas.getAllByTestId("card").flatMap(card => within(card).getAllByRole("button")).filter(button => button.textContent !== "Try again").map(button => button.getBoundingClientRect().top);
    const before = places();
    for (const name of Object.keys(costs)) {
      await userEvent.click(canvas.getByRole("button", {
        name
      }));
      await expect(places()).toEqual(before);
    }
  }
}`,...m.parameters?.docs?.source},description:{story:`What it costs can come in while somebody is about to answer. Whatever that is,
at a phone's width and in the panel, every button stays where it was.`,...m.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "accepted"
  }
}`,...h.parameters?.docs?.source},description:{story:"Answered. The card keeps saying the organiser was never told.",...h.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "tentative"
  }
}`,...u.parameters?.docs?.source},description:{story:"Answered maybe. On the calendar as tentative, and the organiser was not told.",...u.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "declined"
  }
}`,...g.parameters?.docs?.source},description:{story:"Declined, with the way back to offering other times still open.",...g.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "declined",
    clashes: "failed"
  }
}`,...v.parameters?.docs?.source},description:{story:"Declined, and the calendars couldn't be checked, so no other times yet.",...v.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "accepted",
    onReopen: undefined
  }
}`,...y.parameters?.docs?.source},description:{story:"Answered, then the organiser's cancellation was answered into the same event, so this one offers no Change.",...y.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    invite: {
      ...kickoffInvite,
      state: "dismissed"
    }
  }
}`,...w.parameters?.docs?.source},description:{story:"Dismissed without an answer. Change brings the answers back.",...w.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    invite: superseded,
    onOpenNewer: () => undefined
  }
}`,...b.parameters?.docs?.source},description:{story:"A later message carried a higher SEQUENCE, so this one is not the question.",...b.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    invite: cancelled,
    rsvp: "accepted",
    onRemove: () => undefined
  }
}`,...f.parameters?.docs?.source},description:{story:"Cancelled, and still on the calendar until the reader takes it off.",...f.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    touch: true
  }
}`,...C.parameters?.docs?.source},description:{story:"Thumb-sized targets, wrapped so three answers fit a phone.",...C.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [rsvp, setRsvp] = useState<RsvpState>("noReply");
    const [dismissed, setDismissed] = useState(false);
    return <CalendarInviteCard {...base} invite={{
      ...kickoffInvite,
      state: dismissed ? "dismissed" : "pending"
    }} rsvp={rsvp} onAdd={() => setRsvp("accepted")} onTentative={() => setRsvp("tentative")} onDecline={() => setRsvp("declined")} mute={{
      sender: "Priya Natarajan",
      onMute: () => setDismissed(true)
    }} onReopen={() => {
      setRsvp("noReply");
      setDismissed(false);
    }} />;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const top = (name: string) => canvas.getByRole("button", {
      name
    }).getBoundingClientRect().top;
    const answers = top("Add to calendar");
    for (const answer of ["Add to calendar", "Maybe", "Decline", "Stop offering invitations from Priya Natarajan"]) {
      await userEvent.click(canvas.getByRole("button", {
        name: answer
      }));
      await expect(canvas.queryByText(/booked|clashes/)).toBeNull();
      await expect(top("Change")).toBe(answers);
      await userEvent.click(canvas.getByRole("button", {
        name: "Change"
      }));
      await expect(top("Add to calendar")).toBe(answers);
    }
  }
}`,...R.parameters?.docs?.source},description:{story:`The card answering for real, so the review is a click-through. Every answer,
dismissing included, offers Change, which asks again. An answered card says
nothing about the time, and its buttons stand where the others stood.`,...R.parameters?.docs?.description}}};const me=["WithAClash","NothingBooked","ReadingTheCalendars","CouldNotCheck","SeveralClashes","KeepsItsButtonsInPlace","AlreadyOnTheCalendar","AnsweredMaybe","Declined","DeclinedCouldNotCheck","AnsweredThenCancelled","Dismissed","OvertakenByANewerRevision","Cancelled","Touch","Answering"];export{h as AlreadyOnTheCalendar,u as AnsweredMaybe,y as AnsweredThenCancelled,R as Answering,f as Cancelled,p as CouldNotCheck,g as Declined,v as DeclinedCouldNotCheck,w as Dismissed,m as KeepsItsButtonsInPlace,c as NothingBooked,b as OvertakenByANewerRevision,d as ReadingTheCalendars,l as SeveralClashes,C as Touch,i as WithAClash,me as __namedExportsOrder,le as default};
