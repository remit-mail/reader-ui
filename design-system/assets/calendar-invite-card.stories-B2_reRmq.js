import{r as B,j as r}from"./iframe-wrmODriB.js";import{C as D}from"./calendar-invite-card-6A6zBOoT.js";import{d as j,k as S}from"./intelligence-calendar-fixtures-MHSjaoJ7.js";import"./preload-helper-PPVm8Dsz.js";import"./calendar-color-B3b52UcH.js";import"./cn-9uPUWyqs.js";import"./calendar-clash-strip-B--z6b5a.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./clock-DzhCmjk9.js";import"./createLucideIcon-r-G-k1tZ.js";import"./triangle-alert-_kawEMNS.js";import"./check-C2zXITCu.js";import"./calendar-parse-badge-BgWh3pfW.js";import"./file-text-D1BRCAQg.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./rsvp-badge-DmMYtCX8.js";import"./minus-CNt3r8oI.js";import"./trash-BOTUFfr_.js";import"./calendar-CJz4o8-C.js";import"./bell-off-DjfaMHtp.js";const{expect:T,userEvent:E,within:N}=__STORYBOOK_MODULE_TEST__,le={title:"Design System/Calendar/Invite card",component:D,parameters:{layout:"padded",docs:{description:{component:`The invitation as the thing it is, rather than an attachment nobody opens.
What saying yes runs into is stated above the button, and the card says the
organiser hears nothing — this plan sends no reply at all.`}}},decorators:[a=>r.jsx("div",{className:"max-w-md",children:r.jsx(a,{})})]},I={onAdd:()=>{},onTentative:()=>{},onDecline:()=>{},onReopen:()=>{},onOfferOtherTimes:()=>{},onCheckAgain:()=>{}},e={invite:S,whenText:"Thursday 11 June, 14:00 – 15:00",calendarName:"Work",color:"cal-2",clashes:j,rsvp:"noReply",...I},M={...S,state:"superseded",sequence:1,evidence:"invite.ics · METHOD:REQUEST · SEQUENCE:1"},_={...S,state:"cancelled",sequence:2,evidence:"cancel.ics · METHOD:CANCEL · STATUS:CANCELLED"},i={args:e},c={args:{...e,clashes:[]}},d={args:{...e,clashes:"reading"}},p={args:{...e,busy:!0}},l={args:{...e,clashes:"failed"}},x=a=>({id:a,label:`Busy ${a}`}),O=["09:00 – 09:30","10:00 – 10:30","11:00 – 11:30","12:00 – 12:30"].map(x),m={args:{...e,clashes:O}},A={Reading:"reading",Failed:"failed",Free:[],One:[x("14:00 – 15:00")],Several:O,"Long title":[x("14:00 – 15:00, a yearly review with every team of the company")]},u={tags:["!dev"],render:()=>{const[a,t]=B.useState("Reading");return r.jsxs(r.Fragment,{children:[Object.keys(A).map(s=>r.jsx("button",{type:"button",onClick:()=>t(s),children:s},s)),["w-72","w-88"].map(s=>r.jsx("div",{className:s,"data-testid":"card",children:r.jsx(D,{...e,clashes:A[a]})},s))]})},play:async({canvasElement:a})=>{const t=N(a),s=()=>t.getAllByTestId("card").flatMap(n=>N(n).getAllByRole("button")).filter(n=>n.textContent!=="Try again").map(n=>n.getBoundingClientRect().top),o=s();for(const n of Object.keys(A))await E.click(t.getByRole("button",{name:n})),await T(s()).toEqual(o)}},h={args:{...e,rsvp:"accepted"}},g={args:{...e,rsvp:"tentative"}},v={args:{...e,rsvp:"declined"}},y={args:{...e,rsvp:"declined",clashes:"failed"}},w={args:{...e,rsvp:"accepted",onReopen:void 0}},b={args:{...e,invite:{...S,state:"dismissed"}}},f={args:{...e,invite:M,onOpenNewer:()=>{}}},C={args:{...e,invite:_,rsvp:"accepted",onRemove:()=>{}}},R={args:{...e,touch:!0}},k={render:()=>{const[a,t]=B.useState("noReply"),[s,o]=B.useState(!1);return r.jsx(D,{...e,invite:{...S,state:s?"dismissed":"pending"},rsvp:a,onAdd:()=>t("accepted"),onTentative:()=>t("tentative"),onDecline:()=>t("declined"),mute:{sender:"Priya Natarajan",onMute:()=>o(!0)},onReopen:()=>{t("noReply"),o(!1)}})},play:async({canvasElement:a})=>{const t=N(a),s=n=>t.getByRole("button",{name:n}).getBoundingClientRect().top,o=s("Add to calendar");for(const n of["Add to calendar","Maybe","Decline","Stop offering invitations from Priya Natarajan"])await E.click(t.getByRole("button",{name:n})),await T(t.queryByText(/booked|clashes/)).toBeNull(),await T(s("Change")).toBe(o),await E.click(t.getByRole("button",{name:"Change"})),await T(s("Add to calendar")).toBe(o)}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
    busy: true
  }
}`,...p.parameters?.docs?.source},description:{story:"An answer is on its way, so the buttons wait and the card says why.",...p.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    clashes: "failed"
  }
}`,...l.parameters?.docs?.source},description:{story:"The calendars couldn't be checked, so the card doesn't call the time free.",...l.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    clashes: morning
  }
}`,...m.parameters?.docs?.source},description:{story:"More than a line holds: the sentence counts them, and the day lists them.",...m.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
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
}`,...u.parameters?.docs?.source},description:{story:`What it costs can come in while somebody is about to answer. Whatever that is,
at a phone's width and in the panel, every button stays where it was.`,...u.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "accepted"
  }
}`,...h.parameters?.docs?.source},description:{story:"Answered. The card keeps saying the organiser was never told.",...h.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "tentative"
  }
}`,...g.parameters?.docs?.source},description:{story:"Answered maybe. On the calendar as tentative, and the organiser was not told.",...g.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "declined"
  }
}`,...v.parameters?.docs?.source},description:{story:"Declined, with the way back to offering other times still open.",...v.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "declined",
    clashes: "failed"
  }
}`,...y.parameters?.docs?.source},description:{story:"Declined, and the calendars couldn't be checked, so no other times yet.",...y.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    rsvp: "accepted",
    onReopen: undefined
  }
}`,...w.parameters?.docs?.source},description:{story:"Answered, then the organiser's cancellation was answered into the same event, so this one offers no Change.",...w.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    invite: {
      ...kickoffInvite,
      state: "dismissed"
    }
  }
}`,...b.parameters?.docs?.source},description:{story:"Dismissed without an answer. Change brings the answers back.",...b.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    invite: superseded,
    onOpenNewer: () => undefined
  }
}`,...f.parameters?.docs?.source},description:{story:"A later message carried a higher SEQUENCE, so this one is not the question.",...f.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    invite: cancelled,
    rsvp: "accepted",
    onRemove: () => undefined
  }
}`,...C.parameters?.docs?.source},description:{story:"Cancelled, and still on the calendar until the reader takes it off.",...C.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  args: {
    ...base,
    touch: true
  }
}`,...R.parameters?.docs?.source},description:{story:"Thumb-sized targets, wrapped so three answers fit a phone.",...R.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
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
}`,...k.parameters?.docs?.source},description:{story:`The card answering for real, so the review is a click-through. Every answer,
dismissing included, offers Change, which asks again. An answered card says
nothing about the time, and its buttons stand where the others stood.`,...k.parameters?.docs?.description}}};const me=["WithAClash","NothingBooked","ReadingTheCalendars","Saving","CouldNotCheck","SeveralClashes","KeepsItsButtonsInPlace","AlreadyOnTheCalendar","AnsweredMaybe","Declined","DeclinedCouldNotCheck","AnsweredThenCancelled","Dismissed","OvertakenByANewerRevision","Cancelled","Touch","Answering"];export{h as AlreadyOnTheCalendar,g as AnsweredMaybe,w as AnsweredThenCancelled,k as Answering,C as Cancelled,l as CouldNotCheck,v as Declined,y as DeclinedCouldNotCheck,b as Dismissed,u as KeepsItsButtonsInPlace,c as NothingBooked,f as OvertakenByANewerRevision,d as ReadingTheCalendars,p as Saving,m as SeveralClashes,R as Touch,i as WithAClash,me as __namedExportsOrder,le as default};
