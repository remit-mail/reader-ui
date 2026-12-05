import{j as p}from"./iframe-BA_n3tO2.js";import{i as l}from"./calendar-window-B0pZ5L0r.js";import{A as w}from"./AgendaView-CPP9x9Ws.js";import{S as c,c as h,f as y}from"./calendar-story-fixtures-nudx2Ft_.js";import{C as u,j as i,n as v}from"./calendar-story-server-BlSxa7bV.js";import"./preload-helper-PPVm8Dsz.js";import"./agenda-time-BSnlf1Hq.js";import"./agenda-window-CB2TKzXm.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./instance-DcbrR06W.js";import"./useCalendarEvents-B8R0ygyh.js";import"./nav-link-surface-4uCmf5Ch.js";import"./cn-IyxL_b2c.js";import"./index-ByzRa4Kz.js";import"./index-Di2JBkDE.js";import"./wizard-steps-M1TSt1Tg.js";import"./filter-rule-CPGV50Cj.js";import"./useMediaQuery-DwLSj2Bc.js";import"./mailbox-name-CfEfTTjc.js";import"./use-match-media-DdacWI6f.js";import"./folder-role-DtUq4oPo.js";import"./folder-tree-lS__Eg2V.js";import"./inbox-Dcy7lFhm.js";import"./createLucideIcon-AWDdwIHk.js";import"./file-text-DDNTtgxT.js";import"./send-C_KRLMXU.js";import"./mails-CtzaYRkI.js";import"./octagon-alert-C3zv1g_Q.js";import"./trash-B_1UmyUl.js";import"./star-CeKgwdAj.js";import"./react-query.gen-DZsXYsuo.js";import"./client.gen-84yaupxO.js";import"./app-info-OFg2FO6R.js";import"./pwa-update-D9VZHS8J.js";import"./AgendaStrip-DH5cn8bR.js";import"./agenda-flow-BStNpPay.js";import"./calendar-color-CqvBY603.js";import"./calendar-event-chip-D32O-3Fw.js";import"./repeat-DLovFRXf.js";import"./mail-BEfEEkO9.js";import"./globe-DW9vUlOs.js";import"./chevron-right-0S7WzfdF.js";import"./map-pin-tg2N5AFd.js";import"./agenda-panels-DNg0qQV4.js";import"./clock-ByL1ZI6u.js";import"./ErrorState-DSKvKD0W.js";import"./circle-alert-DdEXuE_m.js";import"./queryClient-B61_qquP.js";import"./client-D1nDSSAh.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./api-f91tCyDc.js";import"./network-error-tuI5IsFH.js";const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,g=`/calendar/agenda/${c}`,d=a=>(e=>{const o=new URL(e.url);return o.pathname.endsWith("/calendars")?i({items:h}):o.pathname.endsWith("/calendar-events")?a(o):i({items:[]})});function f({density:a,server:e}){return p.jsx("div",{className:"flex h-dvh flex-col bg-canvas",children:p.jsx(u,{entry:g,server:e,pane:p.jsx(w,{density:a,onPickSlot:()=>{}})})})}const fe={title:"Playground/Shipped/Calendar/Agenda view",component:f,parameters:{layout:"fullscreen"},args:{density:"comfortable",server:d(a=>i({items:l(a,y)}))}},r={play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByText("Roadmap review")).toBeVisible(),await t(e.getByText("Standup")).toBeVisible()}},s={args:{server:d(v)},play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByTestId(`agenda-day-pending-${c}`)).toBeVisible(),await t(e.queryByText("Roadmap review")).toBeNull()}},n={args:{server:d(()=>i({message:"The window has to be shorter than a year."},400))},play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByText("Couldn't load these days")).toBeVisible(),await t(e.queryByText("Roadmap review")).toBeNull()}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Roadmap review")).toBeVisible();
    await expect(canvas.getByText("Standup")).toBeVisible();
  }
}`,...r.parameters?.docs?.source},description:{story:"The weeks around the day the address names, drawn from what the server sent.",...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    server: answering(never)
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByTestId(\`agenda-day-pending-\${STORY_DATE}\`)).toBeVisible();
    await expect(canvas.queryByText("Roadmap review")).toBeNull();
  }
}`,...s.parameters?.docs?.source},description:{story:`The weeks are still out. Every day keeps the row it will occupy, so nothing
jumps when the answers land — and, which matters more, an unanswered day says
so rather than drawing as a day with nothing booked on it.`,...s.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    server: answering(() => json({
      message: "The window has to be shorter than a year."
    }, 400))
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Couldn't load these days")).toBeVisible();
    await expect(canvas.queryByText("Roadmap review")).toBeNull();
  }
}`,...n.parameters?.docs?.source},description:{story:`The read was refused. This is the state an empty strip must never be confused
with: a fortnight drawn blank because the request failed reads as a fortnight
with nothing in it, and the reader gives the time away.`,...n.parameters?.docs?.description}}};const xe=["Populated","LoadingWeeks","RefusedRead"];export{s as LoadingWeeks,r as Populated,n as RefusedRead,xe as __namedExportsOrder,fe as default};
