import{j as o,r}from"./iframe-CupnK-LR.js";import{i as e,o as i,t as P,n as D,a as z,s as G,c as J,f as X,b as Z,p as ee}from"./intelligence-calendar-fixtures-MHSjaoJ7.js";import{I as te}from"./intelligence-panel-CmJA5sgR.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-BH8V4nx6.js";import"./bell-off-HI6NVE6b.js";import"./createLucideIcon-DFQQEYhr.js";import"./sparkles-ewSvKJBF.js";import"./star-oWyN1JBF.js";import"./cn-9uPUWyqs.js";import"./calendar-days-DYYRIxZZ.js";import"./reply-Bq2LE81h.js";import"./globe-BLbXrCQc.js";import"./mail-DfVncj5I.js";import"./repeat-Bi3aTNPE.js";import"./calendar-color-B3b52UcH.js";import"./calendar-invite-card-CUIx74Ia.js";import"./calendar-BEjoeIRa.js";import"./check-DbeHJhw9.js";import"./clock-dlK01FE0.js";import"./map-pin--xDLZOMX.js";import"./trash-PLN4anYc.js";import"./x-B7EjNfBT.js";import"./calendar-clash-strip-K5eD3ucs.js";import"./triangle-alert-DZtnsUo5.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./calendar-parse-badge-CS_hikP-.js";import"./file-text-CH2L6TZi.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./button-link-D9aA2oKO.js";import"./alert-CUDljE4a.js";import"./rsvp-badge-ChtuYw-o.js";import"./minus-DX3fGSLu.js";import"./calendar-slot-offers-BYsnacQI.js";import"./calendar-suggestion-list-CZI2kXok.js";import"./empty-Bz_4lrTG.js";import"./event-suggestion-card-Ver4jFC6.js";import"./plus-D9iBd2RS.js";import"./blocked-reason-DhapV0vJ.js";import"./enums-DnN4MaBU.js";import"./badge-BS4pm0_1.js";import"./sender-avatar-BdEYjS5N.js";import"./avatar-DLrUXdg2.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./tabs-CyBH9rsH.js";import"./useControlled-B6t5pF-q.js";import"./CompositeList-CKemDRWv.js";import"./reason-parts-FpouY41m.js";import"./isElementDisabled-CwHw_lZC.js";import"./composite-f_NqReR6.js";import"./composite-DfJs4YWh.js";import"./DirectionContext-ABOZY7Yp.js";import"./useBaseUiId-C9QItP5R.js";import"./useCompositeItem-B0qzefNb.js";import"./inertValue-C8JTnffY.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";const{expect:ne,userEvent:ie,within:se}=__STORYBOOK_MODULE_TEST__,vt={title:"Playground/Shipped/Mail/IntelligencePanel calendar tab",parameters:{layout:"centered",docs:{description:{component:`Option B, re-shaped. The calendar is not a second page you go to; it is the
half of the info panel that answers what a message would cost. It is a tab
rather than a longer column because the panel already carries the sender, and
because the question only exists while a decision about time is open.

The rule under every state here: nothing reaches the calendar unless a person
presses the button, and pressing it tells the organiser nothing. This plan
sends no reply, so the card says so where the press happens.`}}}};function re({sender:d,calendar:t,initialTab:x="calendar"}){const[j,_]=r.useState(x),[F,W]=r.useState(t.invite?.rsvp??"noReply"),[Y,I]=r.useState(!1),[M,R]=r.useState(!1),[U,H]=r.useState(t.prose!==void 0),[E,L]=r.useState([]),[$,O]=r.useState([]),[q,V]=r.useState(""),[N,A]=r.useState(""),K=U?{...t.prose??P,picked:E}:void 0,Q={...t,invite:t.invite&&!Y?{...t.invite,invite:M?{...t.invite.invite,state:"dismissed"}:t.invite.invite,rsvp:F,sender:d.sender.name}:void 0,prose:K,suggestions:t.suggestions.filter(s=>!$.includes(s.suggestion.id))};return o.jsxs("div",{className:"flex h-full min-w-0 flex-col",children:[o.jsx(te,{data:d,calendar:{data:Q,selectedEventId:q,actions:{onAddInvite:()=>W("accepted"),onTentativeInvite:t.invite?.invite.state==="cancelled"?void 0:()=>W("tentative"),onDeclineInvite:()=>W("declined"),onReopenInvite:t.invite?.invite.state==="cancelled"?()=>I(!0):()=>{W("noReply"),R(!1)},onMuteInvite:()=>R(!0),onOfferOtherTimes:()=>H(!0),onRemoveInvite:()=>I(!0),onOpenNewerInvite:t.invite?.invite.state==="superseded"?()=>A("opened the newer revision's conversation"):void 0,onToggleSlot:s=>{L(a=>a.includes(s.startTime)?a.filter(k=>k!==s.startTime):[...a,s.startTime])},onReplyWithSlots:()=>A(`opened a reply holding ${(t.prose??P).dayLabel}: ${E.join(", ")}`),onAddSuggestion:(s,a)=>{O(k=>[...k,s]),A(a===""?`added ${s} to the calendar`:`added ${s} on ${a}`)},onDismissSuggestion:s=>O(a=>[...a,s]),onSelectEvent:V}},tab:j,onTabChange:_}),N!==""&&o.jsxs("p",{className:"shrink-0 border-t border-border bg-muted px-3 py-2 text-xs text-faint",children:["Prototype: ",N]})]})}const B="https://github.com/remit-mail/reader/issues/new";function n(d,t,x){return{render:()=>o.jsx("div",{className:"h-[860px] w-[480px] rounded-lg bg-card",children:o.jsx(re,{sender:d,calendar:t,initialTab:x})})}}const c=n(i,e),p=n(i,{...e,invite:e.invite&&{...e.invite,failure:"Couldn't add this to your calendar: the calendar it was going into is gone. Try again, or answer from your calendar app.",reportHref:B}}),h=n(i,{...e,invite:e.invite&&{...e.invite,busy:!0}}),l=n(i,{...e,invite:e.invite&&{...e.invite,rsvp:"declined"}}),m=n(i,{...e,invite:e.invite&&{...e.invite,invite:{...e.invite.invite,state:"dismissed"},clashes:[]}}),u=n(i,{...e,invite:e.invite&&{...e.invite,rsvp:"tentative"}}),v=n(i,{...e,invite:e.invite&&{...e.invite,addBlocked:o.jsxs(o.Fragment,{children:["You have no calendar yet, so there is nowhere to add this."," ",o.jsx("a",{href:"#calendars",className:"font-medium text-primary hover:underline",children:"Create a calendar"})]})}}),g=n(i,{...D,failure:"Couldn't read the invitations in this message. Reopen it to try again.",reportHref:B}),y=n(i,z),w={...n(i,G),play:async({canvasElement:d})=>{const t=se(d);await ie.click(t.getByRole("button",{name:"Open the newer invitation"})),await ne(t.getByText("Prototype: opened the newer revision's conversation")).toBeVisible()}},f=n(i,J),b=n(Z,X),S=n(i,ee),T=n(i,D),C=n(i,e,"sender");c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:"panel(organiserSender, inviteWithClash)",...c.parameters?.docs?.source},description:{story:`An invitation, and the thing every mail client leaves out. The clash is with
a dentist appointment on the personal account: two calendars, two accounts,
one afternoon, and it is stated above the button rather than discovered
after. The button reads "Add to calendar" because that is all pressing it
does — Priya learns nothing from it, and the card says so.`,...c.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    failure: "Couldn't add this to your calendar: the calendar it was going into is gone. Try again, or answer from your calendar app.",
    reportHref: REPORT
  }
})`,...p.parameters?.docs?.source},description:{story:`An answer the server turned down. The card keeps its buttons and says why in
the place the press happened, so a refusal never reads as a dead button.`,...p.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    busy: true
  }
})`,...h.parameters?.docs?.source},description:{story:`An answer on its way. The buttons wait for it rather than letting a second
press send a second request.`,...h.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    rsvp: "declined"
  }
})`,...l.parameters?.docs?.source},description:{story:`Declined, and said so. Nothing was written to a calendar and nothing was
sent to the organiser.`,...l.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    invite: {
      ...inviteWithClash.invite.invite,
      state: "dismissed"
    },
    clashes: []
  }
})`,...m.parameters?.docs?.source},description:{story:`Dismissed, or muted, without an answer. The card stays beside the message,
and Change brings the answers back.`,...m.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...inviteWithClash,
  invite: inviteWithClash.invite && {
    ...inviteWithClash.invite,
    rsvp: "tentative"
  }
})`,...u.parameters?.docs?.source},description:{story:`Answered maybe. The event is on the calendar as tentative, and the organiser
was not told.`,...u.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`panel(organiserSender, {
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
})`,...v.parameters?.docs?.source},description:{story:`No calendar to write to yet. Adding and maybe wait for one, with the way to make it;
declining and muting write nothing to a calendar and stay live.`,...v.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`panel(organiserSender, {
  ...nothingAboutTime,
  failure: "Couldn't read the invitations in this message. Reopen it to try again.",
  reportHref: REPORT
})`,...g.parameters?.docs?.source},description:{story:`The invitations in this message could not be read. The tab says so, with the
way to report it, rather than claiming the message says nothing about time.`,...g.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:"panel(organiserSender, inviteWithoutClash)",...y.parameters?.docs?.source},description:{story:`The same invitation an hour later. Nothing is booked over it, and the panel
says that too — silence there would read as "not checked", which is the same
as not knowing.`,...y.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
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
}`,...w.parameters?.docs?.source},description:{story:`A later message carried a higher SEQUENCE for the same UID. The stale one is
dimmed and its buttons are gone: answering a revision that has been replaced
puts the wrong hour on the calendar, so the card offers the newer one instead
of an answer, and pressing it opens the conversation that carries it.`,...w.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:"panel(organiserSender, cancelledInvite)",...f.parameters?.docs?.source},description:{story:`METHOD:CANCEL on something already accepted. Reader does not take it off by
itself: nothing leaves the calendar without a person saying so, for the same
reason nothing reaches it that way. Until then the event is still there and
the card says why.`,...f.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:"panel(airlineSender, flightConfirmation)",...b.parameters?.docs?.source},description:{story:`A flight confirmation, read out of a machine-readable booking block rather
than an attached invitation. The airline printed 20:25 for the arrival and
never said whose clock; Lisbon runs an hour behind. Add stays refused until
someone picks one, because booking the wrong hour is worse than asking.`,...b.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:"panel(organiserSender, proseTimeThread)",...S.parameters?.docs?.source},description:{story:`"Can we do Thursday?" — three hours named in prose, each checked against the
day. Two are already booked and that is readable without leaving the message.
The half-hours under them go into the reply as plain text; ticking one books
nothing.`,...S.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:"panel(organiserSender, nothingAboutTime)",...T.parameters?.docs?.source},description:{story:`A message with no time in it. The tab is still there — it is part of the
panel, not something that appears and disappears — and it says plainly that
there is nothing to decide rather than showing an empty frame.`,...T.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:'panel(organiserSender, inviteWithClash, "sender")',...C.parameters?.docs?.source},description:{story:`The Sender tab, unchanged. Every section that was in the panel before is
where it was; the strip above it is the only thing that is new.`,...C.parameters?.docs?.description}}};const gt=["InviteWithAClash","AnswerRefused","AnswerInFlight","Declined","Dismissed","AnsweredMaybe","NoCalendarYet","ReadFailure","InviteWithNothingBooked","SupersededInvitation","CancellationAwaitingYou","FlightConfirmation","ProseTimeThread","EmptyCalendarTab","SenderTabUnchanged"];export{h as AnswerInFlight,p as AnswerRefused,u as AnsweredMaybe,f as CancellationAwaitingYou,l as Declined,m as Dismissed,T as EmptyCalendarTab,b as FlightConfirmation,c as InviteWithAClash,y as InviteWithNothingBooked,v as NoCalendarYet,S as ProseTimeThread,g as ReadFailure,C as SenderTabUnchanged,w as SupersededInvitation,gt as __namedExportsOrder,vt as default};
