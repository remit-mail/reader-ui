import{j as e,r as m}from"./iframe-CupnK-LR.js";import{E as a}from"./event-suggestion-card-Ver4jFC6.js";import"./preload-helper-PPVm8Dsz.js";import"./globe-BLbXrCQc.js";import"./createLucideIcon-DFQQEYhr.js";import"./mail-DfVncj5I.js";import"./plus-D9iBd2RS.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./blocked-reason-DhapV0vJ.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const R={title:"Design System/Calendar/Suggestion card",component:a,parameters:{layout:"padded",docs:{description:{component:`What the reader found in a mail, waiting for a person. It sits on a dashed
card off the grid: a suggestion is never a provisional event that someone has
to notice and take back off the calendar.`}}},decorators:[i=>e.jsx("div",{className:"max-w-sm",children:e.jsx(i,{})})]},d={id:"s1",title:"Stay in Lisbon",start:"2026-06-19",end:"2026-06-23",allDay:!0,location:"Alfama, Lisbon",threadId:"thr_airbnb",threadSubject:"Your reservation in Lisbon is confirmed",sender:"Airbnb",senderAddress:"automated@airbnb.example",confidence:.94,ambiguity:"",suggestedCalendarId:"c5",timeZone:"Europe/Lisbon",zoneCertainty:"explicit"},p={onAdd:()=>{},onReview:()=>{},onDismiss:()=>{}},o={render:()=>e.jsx(a,{suggestion:d,whenText:"Friday 19 June – Monday 22 June",...p})},t={render:()=>e.jsx(a,{suggestion:{...d,id:"s2",title:"Analytics pilot — first call",allDay:!1,location:"",threadSubject:"Following up: analytics pilot proposal",sender:"Erik Wahlberg",confidence:.38,ambiguity:'Asked for "some time Tuesday" and named no hour. Two Tuesdays fit.'},whenText:"Tuesday 16 June · 09:00 – 10:00",...p})},y=[{timeZone:"Europe/Lisbon",label:"16:00 in Lisbon",note:"17:00 on your own clock. The hour she keeps."},{timeZone:"Europe/Amsterdam",label:"16:00 in Amsterdam",note:"15:00 where she is."}],b={...d,id:"s3",title:"Kickoff call — Lisbon venue",allDay:!1,location:"Meet link",threadSubject:"Kickoff call on Wednesday at 16:00",sender:"Rita Sousa",confidence:.66,ambiguity:"Rita writes from Lisbon and names 16:00 without a clock. Lisbon runs an hour behind Amsterdam.",timeZone:"",zoneCertainty:"ambiguous",zoneOptions:y};function u({picked:i}){const[h,g]=m.useState(i),[c,l]=m.useState("");return e.jsxs("div",{className:"flex flex-col gap-2",children:[e.jsx(a,{suggestion:b,whenText:"Wednesday 17 June · 16:00 – 17:00",zoneChoice:h,onZoneChoice:g,onAdd:r=>l(`Added on ${r}`),onReview:r=>l(`Editor opened on ${r}`),onDismiss:()=>{}}),e.jsx("p",{className:"text-xs text-faint",children:c===""?"Nothing has left the card yet.":c})]})}const n={name:"The zone we cannot determine",render:()=>e.jsx(u,{picked:""})},s={name:"The clock is picked",render:()=>e.jsx(u,{picked:"Europe/Lisbon"})};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <EventSuggestionCard suggestion={base} whenText="Friday 19 June – Monday 22 June" {...handlers} />
}`,...o.parameters?.docs?.source},description:{story:"A booking mail that gave every field it needed to.",...o.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <EventSuggestionCard suggestion={{
    ...base,
    id: "s2",
    title: "Analytics pilot — first call",
    allDay: false,
    location: "",
    threadSubject: "Following up: analytics pilot proposal",
    sender: "Erik Wahlberg",
    confidence: 0.38,
    ambiguity: 'Asked for "some time Tuesday" and named no hour. Two Tuesdays fit.'
  }} whenText="Tuesday 16 June · 09:00 – 10:00" {...handlers} />
}`,...t.parameters?.docs?.source},description:{story:"What it could not settle is named, not smoothed over.",...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  name: "The zone we cannot determine",
  render: () => <GatedCall picked="" />
}`,...n.parameters?.docs?.source},description:{story:`The mail printed an hour and never said whose clock it is on. Both ways out
of the card are dimmed and stay dimmed until one is picked — an hour guessed
wrong is a call missed, and an editor opened on that hour hides the guess
behind a field the reader is invited to trust.`,...n.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "The clock is picked",
  render: () => <GatedCall picked="Europe/Lisbon" />
}`,...s.parameters?.docs?.source},description:{story:`Answered. Both buttons are live, and each carries the clock that was named —
Add books it, Change first opens on it.`,...s.parameters?.docs?.description}}};const z=["ReadCleanly","WithAmbiguity","ZoneWeCannotDetermine","ZonePicked"];export{o as ReadCleanly,t as WithAmbiguity,s as ZonePicked,n as ZoneWeCannotDetermine,z as __namedExportsOrder,R as default};
