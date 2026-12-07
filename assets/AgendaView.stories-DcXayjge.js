import{j as p}from"./iframe-DcQUd8TX.js";import{S as c,c as l,f as w}from"./calendar-story-fixtures-BjKMJLHR.js";import{i as h}from"./calendar-window-CwJkPWYH.js";import{A as y}from"./AgendaView-CiI4sSQE.js";import{C as u,j as i,n as v}from"./calendar-story-server-Bc94aWY3.js";import"./preload-helper-PPVm8Dsz.js";import"./agenda-time-BSnlf1Hq.js";import"./agenda-window-CB2TKzXm.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./instance-DcbrR06W.js";import"./useCalendarEvents-BeHD-rBK.js";import"./nav-link-surface-9i5M-1YO.js";import"./cn-IyxL_b2c.js";import"./index-CsGyoAsy.js";import"./index-CcGK8Ayw.js";import"./wizard-steps-M1TSt1Tg.js";import"./filter-rule-CPGV50Cj.js";import"./useMediaQuery-BxM-mKPN.js";import"./mailbox-name-CfEfTTjc.js";import"./use-match-media-A4L6YQ7p.js";import"./folder-role-DsQBKQJT.js";import"./mails-BngzTP1v.js";import"./createLucideIcon-cebxmw7o.js";import"./file-text-COXiiiRf.js";import"./inbox-DL4_G7mX.js";import"./octagon-alert-zMGBmHaI.js";import"./send-CdgSwpqV.js";import"./star-DImUQykP.js";import"./trash-zoajb397.js";import"./folder-tree-lS__Eg2V.js";import"./react-query.gen-CXxwWB4H.js";import"./client.gen-84yaupxO.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";import"./AgendaStrip-CJbFatKi.js";import"./agenda-flow-CYWRili1.js";import"./chevron-right-DWX2szMI.js";import"./map-pin-CMyDo7I7.js";import"./calendar-color-CqvBY603.js";import"./calendar-event-chip-Bx-haMjZ.js";import"./globe-K37jBVn1.js";import"./mail-BrYjS5O1.js";import"./repeat-2uSzHqLw.js";import"./agenda-panels-CN7bfhcz.js";import"./clock-Bp6dQE1-.js";import"./ErrorState-mGhwBDsX.js";import"./circle-alert-CGF2Gdx6.js";import"./client-960UL7UN.js";import"./runtime-config-DBlvo6KV.js";import"./api-vk2Vs72t.js";const{expect:t,within:m}=__STORYBOOK_MODULE_TEST__,g=`/calendar/agenda/${c}`,d=a=>(e=>{const o=new URL(e.url);return o.pathname.endsWith("/calendars")?i({items:l}):o.pathname.endsWith("/calendar-events")?a(o):i({items:[]})});function f({density:a,server:e}){return p.jsx("div",{className:"flex h-dvh flex-col bg-canvas",children:p.jsx(u,{entry:g,server:e,pane:p.jsx(y,{density:a,onPickSlot:()=>{}})})})}const fe={title:"Playground/Shipped/Calendar/Agenda view",component:f,parameters:{layout:"fullscreen"},args:{density:"comfortable",server:d(a=>i({items:h(a,w,({start:e})=>e)}))}},r={play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByText("Roadmap review")).toBeVisible(),await t(e.getByText("Standup")).toBeVisible()}},s={args:{server:d(v)},play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByTestId(`agenda-day-pending-${c}`)).toBeVisible(),await t(e.queryByText("Roadmap review")).toBeNull()}},n={args:{server:d(()=>i({message:"The window has to be shorter than a year."},400))},play:async({canvasElement:a})=>{const e=m(a);await t(await e.findByText("Couldn't load these days")).toBeVisible(),await t(e.queryByText("Roadmap review")).toBeNull()}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
