import{j as p}from"./iframe-ClOepYeZ.js";import{i as l}from"./calendar-window-B0pZ5L0r.js";import{A as w}from"./AgendaView-Bkf33mu2.js";import{S as c,c as h,f as y}from"./calendar-story-fixtures-nudx2Ft_.js";import{C as u,j as i,n as v}from"./calendar-story-server-DKS-DWwt.js";import"./preload-helper-PPVm8Dsz.js";import"./agenda-time-BSnlf1Hq.js";import"./agenda-window-CB2TKzXm.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./instance-DcbrR06W.js";import"./useCalendarEvents-C0xWIGgP.js";import"./nav-link-surface-4K7AMeYQ.js";import"./cn-IyxL_b2c.js";import"./index-NnZw_wCO.js";import"./index-C4zbwJWt.js";import"./wizard-steps-M1TSt1Tg.js";import"./filter-rule-CPGV50Cj.js";import"./useMediaQuery-CQ1ejT0l.js";import"./mailbox-name-CfEfTTjc.js";import"./use-match-media-BsIM7yeh.js";import"./folder-role-B8qZn2Lk.js";import"./folder-tree-lS__Eg2V.js";import"./inbox-w5YyUboX.js";import"./createLucideIcon-B-JOS_DK.js";import"./file-text-CdOEcRh4.js";import"./send-re6PqgfQ.js";import"./mails-BaH7Org2.js";import"./octagon-alert-BcluQ7Le.js";import"./trash-Dem8_cPJ.js";import"./star-CT5ncd3P.js";import"./react-query.gen-BH7-qOC6.js";import"./client.gen-84yaupxO.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";import"./AgendaStrip-mrKdrVXg.js";import"./agenda-flow-Bj99dSBx.js";import"./calendar-color-CqvBY603.js";import"./calendar-event-chip-DUsqIvhq.js";import"./repeat-Q0wmQh12.js";import"./mail-CfvX7_UW.js";import"./globe-DBGdtfoa.js";import"./chevron-right-BDauqlW0.js";import"./map-pin-DNxRhJ8j.js";import"./agenda-panels-OfZkjTYu.js";import"./clock-D38zUBhY.js";import"./ErrorState-B6sW-C29.js";import"./circle-alert-D2MY_iQx.js";import"./queryClient-CpZYSA5B.js";import"./client-CJaZn6h2.js";import"./runtime-config-DBlvo6KV.js";import"./api-vk2Vs72t.js";const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,g=`/calendar/agenda/${c}`,d=a=>(e=>{const o=new URL(e.url);return o.pathname.endsWith("/calendars")?i({items:h}):o.pathname.endsWith("/calendar-events")?a(o):i({items:[]})});function f({density:a,server:e}){return p.jsx("div",{className:"flex h-dvh flex-col bg-canvas",children:p.jsx(u,{entry:g,server:e,pane:p.jsx(w,{density:a,onPickSlot:()=>{}})})})}const xe={title:"Playground/Shipped/Calendar/Agenda view",component:f,parameters:{layout:"fullscreen"},args:{density:"comfortable",server:d(a=>i({items:l(a,y)}))}},r={play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByText("Roadmap review")).toBeVisible(),await t(e.getByText("Standup")).toBeVisible()}},s={args:{server:d(v)},play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByTestId(`agenda-day-pending-${c}`)).toBeVisible(),await t(e.queryByText("Roadmap review")).toBeNull()}},n={args:{server:d(()=>i({message:"The window has to be shorter than a year."},400))},play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByText("Couldn't load these days")).toBeVisible(),await t(e.queryByText("Roadmap review")).toBeNull()}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
with nothing in it, and the reader gives the time away.`,...n.parameters?.docs?.description}}};const Be=["Populated","LoadingWeeks","RefusedRead"];export{s as LoadingWeeks,r as Populated,n as RefusedRead,Be as __namedExportsOrder,xe as default};
