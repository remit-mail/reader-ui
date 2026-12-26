import{j as o,r as f}from"./iframe-CupnK-LR.js";import{C as p}from"./calendar-slot-offers-BYsnacQI.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";const S={title:"Design System/Calendar/Slot offers",component:p,parameters:{layout:"padded",docs:{description:{component:`The day's free gaps as things to hand back, not as a grid to read off.
Picking one is not a booking: it goes into a reply as plain text.`}}}},d="2026-06-11";function e(n,a){return{date:d,endDate:d,startTime:n,endTime:a,allDay:!1}}const u=[e("10:45","11:15"),e("11:30","12:00"),e("12:00","12:30"),e("15:15","15:45"),e("16:00","16:30")];function l({scroll:n}){const[a,m]=f.useState(["11:30"]);return o.jsxs("div",{className:"max-w-sm",children:[o.jsx(p,{slots:u,picked:new Set(a),onToggle:i=>m(c=>c.includes(i.startTime)?c.filter(g=>g!==i.startTime):[...c,i.startTime]),scroll:n}),o.jsxs("p",{className:"mt-2 text-xs text-faint",children:[a.length," would go into the reply. Nothing is booked."]})]})}const r={render:()=>o.jsx(l,{})},s={render:()=>o.jsx(l,{scroll:!0})},t={args:{slots:[],picked:new Set,onToggle:()=>{}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <Offering />
}`,...r.parameters?.docs?.source},description:{story:"The wrapping block, which is what a mouse gets.",...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <Offering scroll />
}`,...s.parameters?.docs?.source},description:{story:"A scrolling rail instead, for a panel too narrow to wrap into.",...s.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    slots: [],
    picked: new Set<string>(),
    onToggle: () => undefined
  }
}`,...t.parameters?.docs?.source},description:{story:"A day with no gap at this length says so rather than drawing an empty row.",...t.parameters?.docs?.description}}};const T=["Wrapping","Scrolling","NothingFree"];export{t as NothingFree,s as Scrolling,r as Wrapping,T as __namedExportsOrder,S as default};
