import{j as s,r}from"./iframe-wrmODriB.js";import{i as e,o as n,t as _,n as F,a as Z,s as ee,c as te,f as ne,b as ae,p as ie}from"./intelligence-calendar-fixtures-MHSjaoJ7.js";import{I as re}from"./intelligence-panel-zYt5yUwh.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-DSVhe8pq.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./calendar-color-B3b52UcH.js";import"./repeat-UsH827by.js";import"./createLucideIcon-r-G-k1tZ.js";import"./mail-Dp0y4tWB.js";import"./globe-DDcAEHA3.js";import"./calendar-invite-card-6A6zBOoT.js";import"./calendar-clash-strip-B--z6b5a.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./clock-DzhCmjk9.js";import"./triangle-alert-_kawEMNS.js";import"./check-C2zXITCu.js";import"./calendar-parse-badge-BgWh3pfW.js";import"./file-text-D1BRCAQg.js";import"./failure-alert-CNfo3E6S.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./rsvp-badge-DmMYtCX8.js";import"./minus-CNt3r8oI.js";import"./trash-BOTUFfr_.js";import"./calendar-CJz4o8-C.js";import"./bell-off-DjfaMHtp.js";import"./calendar-slot-offers-Dd0Yyvxg.js";import"./calendar-suggestion-list-DL1oaGij.js";import"./empty-DISn1LlA.js";import"./sparkles-Bj-aTMbM.js";import"./event-suggestion-card-fhZQFPqI.js";import"./blocked-reason-D9i2WeOJ.js";import"./plus-BQReLriB.js";import"./calendar-days-2ahY0jwz.js";import"./reply-D2gmoaEf.js";import"./badge-BQFo9QPS.js";import"./sender-avatar-DI4QIa4_.js";import"./avatar-DJohDZqT.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./tabs-BNP20Mnr.js";import"./useControlled-DINU6rKk.js";import"./CompositeList-CNNy3XjV.js";import"./reason-parts-_Kal8T7D.js";import"./CompositeRoot-DN2Ab1P2.js";import"./isElementDisabled-CwHw_lZC.js";import"./composite-DDjo2qYd.js";import"./composite-Bm-A_iuB.js";import"./DirectionContext-CdUgSuM5.js";import"./owner-CvMgaIeV.js";import"./useCompositeItem-DZwW_5ck.js";import"./inertValue-BmLeUZ14.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./star-Da6V-JXp.js";import"./code-C4FcRASy.js";const{expect:W,userEvent:se,within:N}=__STORYBOOK_MODULE_TEST__,wt={title:"Design System/Mail/IntelligencePanel calendar tab",parameters:{layout:"centered",docs:{description:{component:`Option B, re-shaped. The calendar is not a second page you go to; it is the
half of the info panel that answers what a message would cost. It is a tab
rather than a longer column because the panel already carries the sender, and
because the question only exists while a decision about time is open.

The rule under every state here: nothing reaches the calendar unless a person
presses the button, and pressing it tells the organiser nothing. This plan
sends no reply, so the card says so where the press happens.`}}}};function M({sender:o,calendar:t,initialTab:R="calendar"}){const[B,I]=r.useState(R),[p,d]=r.useState(t.invite?.rsvp??"noReply"),[H,P]=r.useState(!1),[U,D]=r.useState(!1),[$,G]=r.useState(t.prose!==void 0),[j,V]=r.useState([]),[K,q]=r.useState([]),[Q,z]=r.useState(""),[L,k]=r.useState(""),J=$?{...t.prose??_,picked:j}:void 0,X={...t,invite:t.invite&&!H?{...t.invite,invite:U?{...t.invite.invite,state:"dismissed"}:t.invite.invite,rsvp:p,sender:o.sender.name}:void 0,prose:J,suggestions:t.suggestions.filter(i=>!K.includes(i.suggestion.id))};return s.jsxs("div",{className:"flex h-full min-w-0 flex-col",children:[s.jsx(re,{data:o,calendar:{data:X,selectedEventId:Q,actions:{onAddInvite:()=>d("accepted"),onTentativeInvite:t.invite?.invite.state==="cancelled"?void 0:()=>d("tentative"),onDeclineInvite:()=>d("declined"),onReopenInvite:t.invite?.invite.state==="cancelled"?()=>P(!0):()=>{d("noReply"),D(!1)},onMuteInvite:()=>D(!0),onOfferOtherTimes:()=>G(!0),onRemoveInvite:()=>P(!0),onOpenNewerInvite:t.invite?.invite.state==="superseded"?()=>k("opened the newer revision's conversation"):void 0,onToggleSlot:i=>{V(c=>c.includes(i.startTime)?c.filter(O=>O!==i.startTime):[...c,i.startTime])},onReplyWithSlots:()=>k(`opened a reply holding ${(t.prose??_).dayLabel}: ${j.join(", ")}`),onAddSuggestion:(i,c)=>{q(O=>[...O,i]),k(c===""?`added ${i} to the calendar`:`added ${i} on ${c}`)},onDismissSuggestion:i=>q(c=>[...c,i]),onSelectEvent:z}},tab:B,onTabChange:I}),L!==""&&s.jsxs("p",{className:"shrink-0 border-t border-border bg-muted px-3 py-2 text-xs text-faint",children:["Prototype: ",L]})]})}const Y="https://github.com/remit-mail/reader/issues/new";function a(o,t,R){return{render:()=>s.jsx("div",{className:"h-[860px] w-[480px] rounded-lg bg-card",children:s.jsx(M,{sender:o,calendar:t,initialTab:R})})}}const l=a(n,e),h={globals:{viewport:{value:"mobileNarrow"}},parameters:{layout:"fullscreen"},render:()=>s.jsx(M,{sender:{...n,sender:{...n.sender,name:"events-and-registrations@conference-office.example"}},calendar:e}),play:async({canvasElement:o})=>{const B=N(o).getByRole("button",{name:"Add to calendar"}).closest("section .rounded-lg"),I=B.getBoundingClientRect();for(const p of N(B).getAllByRole("button")){const d=p.getBoundingClientRect();await W(d.height).toBeGreaterThanOrEqual(44),await W(d.left).toBeGreaterThanOrEqual(I.left),await W(d.right).toBeLessThanOrEqual(I.right),await W(p.scrollWidth).toBeLessThanOrEqual(p.clientWidth)}}},m=a(n,{...e,invite:e.invite&&{...e.invite,failure:"Couldn't add this to your calendar: the calendar it was going into is gone. Try again, or answer from your calendar app.",reportHref:Y}}),u=a(n,{...e,invite:e.invite&&{...e.invite,busy:!0}}),v=a(n,{...e,invite:e.invite&&{...e.invite,rsvp:"declined"}}),g=a(n,{...e,invite:e.invite&&{...e.invite,invite:{...e.invite.invite,state:"dismissed"},clashes:[]}}),y=a(n,{...e,invite:e.invite&&{...e.invite,rsvp:"tentative"}}),w=a(n,{...e,invite:e.invite&&{...e.invite,addBlocked:s.jsxs(s.Fragment,{children:["You have no calendar yet, so there is nowhere to add this."," ",s.jsx("a",{href:"#calendars",className:"font-medium text-primary hover:underline",children:"Create a calendar"})]})}}),f=a(n,{...F,failure:"Couldn't read the invitations in this message. Reopen it to try again.",reportHref:Y}),b=a(n,Z),T={...a(n,ee),play:async({canvasElement:o})=>{const t=N(o);await se.click(t.getByRole("button",{name:"Open the newer invitation"})),await W(t.getByText("Prototype: opened the newer revision's conversation")).toBeVisible()}},S=a(n,te),C=a(ae,ne),x=a(n,ie),E=a(n,F),A=a(n,e,"sender");l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:"panel(organiserSender, inviteWithClash)",...l.parameters?.docs?.source},description:{story:`An invitation, and the thing every mail client leaves out. The clash is with
a dentist appointment on the personal account: two calendars, two accounts,
one afternoon, and it is stated above the button rather than discovered
after. The button reads "Add to calendar" because that is all pressing it
does — Priya learns nothing from it, and the card says so.`,...l.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobileNarrow"
    }
  },
  parameters: {
    layout: "fullscreen"
  },
  render: () => <PanelDemo sender={{
    ...organiserSender,
    sender: {
      ...organiserSender.sender,
      name: "events-and-registrations@conference-office.example"
    }
  }} calendar={inviteWithClash} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const add = canvas.getByRole("button", {
      name: "Add to calendar"
    });
    const card = add.closest("section .rounded-lg") as HTMLElement;
    const edge = card.getBoundingClientRect();
    for (const button of within(card).getAllByRole("button")) {
      const place = button.getBoundingClientRect();
      await expect(place.height).toBeGreaterThanOrEqual(44);
      await expect(place.left).toBeGreaterThanOrEqual(edge.left);
      await expect(place.right).toBeLessThanOrEqual(edge.right);
      await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
    }
  }
}`,...h.parameters?.docs?.source},description:{story:`The same card on a narrow phone. Every answer is a thumb's height and stays
inside the card, also with a long sender under "Stop offering invitations".`,...h.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    failure: "Couldn't add this to your calendar: the calendar it was going into is gone. Try again, or answer from your calendar app.",
    reportHref: REPORT
  }
})`,...m.parameters?.docs?.source},description:{story:`An answer the server turned down. The card keeps its buttons and says why in
the place the press happened, so a refusal never reads as a dead button.`,...m.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    busy: true
  }
})`,...u.parameters?.docs?.source},description:{story:`An answer on its way. The buttons wait for it rather than letting a second
press send a second request.`,...u.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    rsvp: "declined"
  }
})`,...v.parameters?.docs?.source},description:{story:`Declined, and said so. Nothing was written to a calendar and nothing was
sent to the organiser.`,...v.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    invite: {
      ...inviteWithClash.invite.invite,
      state: "dismissed"
    },
    clashes: []
  }
})`,...g.parameters?.docs?.source},description:{story:`Dismissed, or muted, without an answer. The card stays beside the message,
and Change brings the answers back.`,...g.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    rsvp: "tentative"
  }
})`,...y.parameters?.docs?.source},description:{story:`Answered maybe. The event is on the calendar as tentative, and the organiser
was not told.`,...y.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    addBlocked: <>
                You have no calendar yet, so there is nowhere to add this.{" "}
                <a href="#calendars" className="font-medium text-primary hover:underline">
                    Create a calendar
                </a>
            </>
  }
})`,...w.parameters?.docs?.source},description:{story:`No calendar to write to yet. Adding and maybe wait for one, with the way to make it;
declining and muting write nothing to a calendar and stay live.`,...w.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...nothingAboutTime,
  failure: "Couldn't read the invitations in this message. Reopen it to try again.",
  reportHref: REPORT
})`,...f.parameters?.docs?.source},description:{story:`The invitations in this message could not be read. The tab says so, with the
way to report it, rather than claiming the message says nothing about time.`,...f.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:"panel(organiserSender, inviteWithoutClash)",...b.parameters?.docs?.source},description:{story:`The same invitation an hour later. Nothing is booked over it, and the panel
says that too — silence there would read as "not checked", which is the same
as not knowing.`,...b.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  ...panel(organiserSender, supersededInvite),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Open the newer invitation"
    }));
    await expect(canvas.getByText("Prototype: opened the newer revision's conversation")).toBeVisible();
  }
}`,...T.parameters?.docs?.source},description:{story:`A later message carried a higher SEQUENCE for the same UID. The stale one is
dimmed and its buttons are gone: answering a revision that has been replaced
puts the wrong hour on the calendar, so the card offers the newer one instead
of an answer, and pressing it opens the conversation that carries it.`,...T.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:"panel(organiserSender, cancelledInvite)",...S.parameters?.docs?.source},description:{story:`METHOD:CANCEL on something already accepted. Reader does not take it off by
itself: nothing leaves the calendar without a person saying so, for the same
reason nothing reaches it that way. Until then the event is still there and
the card says why.`,...S.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:"panel(airlineSender, flightConfirmation)",...C.parameters?.docs?.source},description:{story:`A flight confirmation, read out of a machine-readable booking block rather
than an attached invitation. The airline printed 20:25 for the arrival and
never said whose clock; Lisbon runs an hour behind. Add stays refused until
someone picks one, because booking the wrong hour is worse than asking.`,...C.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:"panel(organiserSender, proseTimeThread)",...x.parameters?.docs?.source},description:{story:`"Can we do Thursday?" — three hours named in prose, each checked against the
day. Two are already booked and that is readable without leaving the message.
The half-hours under them go into the reply as plain text; ticking one books
nothing.`,...x.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:"panel(organiserSender, nothingAboutTime)",...E.parameters?.docs?.source},description:{story:`A message with no time in it. The tab is still there — it is part of the
panel, not something that appears and disappears — and it says plainly that
there is nothing to decide rather than showing an empty frame.`,...E.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:'panel(organiserSender, inviteWithClash, "sender")',...A.parameters?.docs?.source},description:{story:`The Sender tab, unchanged. Every section that was in the panel before is
where it was; the strip above it is the only thing that is new.`,...A.parameters?.docs?.description}}};const ft=["InviteWithAClash","InviteOnAPhone","AnswerRefused","AnswerInFlight","Declined","Dismissed","AnsweredMaybe","NoCalendarYet","ReadFailure","InviteWithNothingBooked","SupersededInvitation","CancellationAwaitingYou","FlightConfirmation","ProseTimeThread","EmptyCalendarTab","SenderTabUnchanged"];export{u as AnswerInFlight,m as AnswerRefused,y as AnsweredMaybe,S as CancellationAwaitingYou,v as Declined,g as Dismissed,E as EmptyCalendarTab,C as FlightConfirmation,h as InviteOnAPhone,l as InviteWithAClash,b as InviteWithNothingBooked,w as NoCalendarYet,x as ProseTimeThread,f as ReadFailure,A as SenderTabUnchanged,T as SupersededInvitation,ft as __namedExportsOrder,wt as default};
