import{j as n}from"./iframe-ClOepYeZ.js";import{a2 as T,a9 as f}from"./useCalendarEvents-C0xWIGgP.js";import{y as x,P as B}from"./ChangeCalendarSuggestion-DRn9FPMP.js";import{a as v,c as b}from"./calendar-story-fixtures-nudx2Ft_.js";import{C as y,j as r}from"./calendar-story-server-DKS-DWwt.js";import"./preload-helper-PPVm8Dsz.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./nav-link-surface-4K7AMeYQ.js";import"./cn-IyxL_b2c.js";import"./index-NnZw_wCO.js";import"./index-C4zbwJWt.js";import"./wizard-steps-M1TSt1Tg.js";import"./filter-rule-CPGV50Cj.js";import"./useMediaQuery-CQ1ejT0l.js";import"./mailbox-name-CfEfTTjc.js";import"./use-match-media-BsIM7yeh.js";import"./folder-role-B8qZn2Lk.js";import"./folder-tree-lS__Eg2V.js";import"./inbox-w5YyUboX.js";import"./createLucideIcon-B-JOS_DK.js";import"./file-text-CdOEcRh4.js";import"./send-re6PqgfQ.js";import"./mails-BaH7Org2.js";import"./octagon-alert-BcluQ7Le.js";import"./trash-Dem8_cPJ.js";import"./star-CT5ncd3P.js";import"./react-query.gen-BH7-qOC6.js";import"./client.gen-84yaupxO.js";import"./instance-DcbrR06W.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";import"./agenda-time-BSnlf1Hq.js";import"./agenda-window-CB2TKzXm.js";import"./calendar-failure-note-BEIX-7GT.js";import"./triangle-alert-BJ58Txlp.js";import"./calendar-suggestion-list-D3G4spbR.js";import"./sparkles-BEXbZT4P.js";import"./event-suggestion-card--bTQ5-pP.js";import"./blocked-reason-Dtzqh9jF.js";import"./button-ABMDeNsj.js";import"./x-_R9tB-zD.js";import"./mail-CfvX7_UW.js";import"./globe-DBGdtfoa.js";import"./plus-BHxO-H9G.js";import"./calendar-clash-strip-OVFnAt1-.js";import"./check-TfiN-s93.js";import"./calendar-event-sidebar-brYBDw9b.js";import"./calendar-guests-DvkFKvzH.js";import"./calendar-event-popup-D2WD_8KA.js";import"./calendar-color-CqvBY603.js";import"./pencil-B0Fxqtvj.js";import"./map-pin-DNxRhJ8j.js";import"./calendar-days-D4aXW_Xa.js";import"./circle-question-mark-Ea0FSqQp.js";import"./event-editor-Bhaa8LWv.js";import"./input-YsmFN_wd.js";import"./select-BCaI9Rzt.js";import"./chevron-down-D1JNC241.js";import"./chevron-right-BDauqlW0.js";import"./repeat-Q0wmQh12.js";import"./ErrorState-B6sW-C29.js";import"./circle-alert-D2MY_iQx.js";import"./useMutation-DcoUlMN2.js";import"./list-pages-BCUbyyea.js";import"./bug-report-C4qup25A.js";import"./runtime-config-DBlvo6KV.js";import"./queryClient-CpZYSA5B.js";import"./client-CJaZn6h2.js";import"./api-vk2Vs72t.js";const{expect:t,userEvent:g,within:o}=__STORYBOOK_MODULE_TEST__,u="cccccccc-cccc-4ccc-8ccc-cccccccccccc",d=(a={})=>({suggestionId:u,accountConfigId:"cfg-1",messageId:"msg-1",bodyPartId:"part-1",icalUid:"uid-kickoff",sequence:0,method:"Request",source:"IcalendarPart",state:"Pending",summary:"Billing migration kickoff",dtStart:"2026-06-11T14:00:00+02:00",dtEnd:"2026-06-11T15:00:00+02:00",endsAtUtc:"2026-06-11T13:00:00Z",allDay:!1,location:"Room Noord",organizer:"priya@example.invalid",zoneCertainty:"Explicit",acceptedCalendarObjectId:"",supersededByMessageId:"",supersededByThreadId:"",createdAt:0,updatedAt:0,answerOvertakenBy:"None",...a}),w=a=>e=>{const i=new URL(e.url);return i.pathname.endsWith("/calendars")?r({items:b}):i.pathname.endsWith("/calendar-suggestions")?r({items:a}):i.pathname.endsWith("/accept")?r({...a[0],state:"Accepted"}):r({items:[]})};function h(){const{changeSuggestionFirst:a,closeToView:e}=T(),i=f();return n.jsxs("div",{className:"flex h-dvh bg-canvas",children:[n.jsx(B,{onChangeFirst:a}),n.jsx("div",{className:"min-w-0 flex-1 border-l border-line",children:i!==void 0&&n.jsx(x,{suggestionId:i,onClose:e})})]})}function E({pending:a,openedFrom:e="address"}){return e==="card"?n.jsx(y,{entry:v,server:w(a),pane:n.jsx(h,{})}):n.jsx("div",{className:"h-dvh max-w-2xl border-l border-line bg-canvas",children:n.jsx(y,{entry:`${v}/suggestion/${u}`,server:w(a),pane:n.jsx(x,{suggestionId:u,onClose:()=>{}})})})}const De={title:"Playground/Shipped/Calendar/Change a suggestion first",component:E,parameters:{layout:"fullscreen"}},s={args:{pending:[d()]},play:async({canvasElement:a})=>{const e=o(a);await t(await e.findByLabelText("Title")).toHaveValue("Billing migration kickoff"),await t(e.getByLabelText("Location")).toHaveValue("Room Noord"),await t(e.getByLabelText("Date")).toHaveValue("2026-06-11"),await t(e.getByRole("button",{name:"Add"})).toBeVisible()}},c={args:{pending:[d({dtStart:"2026-06-11T09:00:00+00:00",dtEnd:"2026-06-11T10:00:00+00:00",endsAtUtc:"2026-06-11T10:00:00Z",zoneCertainty:"Ambiguous"})]},play:async({canvasElement:a})=>{const e=o(a);await t(await e.findByLabelText("Start time")).toHaveValue("09:00"),await t(e.getByText(/named a time zone nothing could resolve/)).toBeVisible()}},m={args:{pending:[]},play:async({canvasElement:a})=>{const e=o(a);await t(await e.findByText(/no longer waiting on you/)).toBeVisible()}},l={args:{pending:[d()]},play:async({canvasElement:a})=>{const e=o(a),i=await e.findByLabelText("Title");await g.clear(i),await g.click(e.getByRole("button",{name:"Add"})),await t(await e.findByRole("alert")).toHaveTextContent("Give the event a title")}},p={args:{pending:[d()],openedFrom:"card"},globals:{viewport:{value:"desktop"}},play:async({canvasElement:a})=>{const e=o(a);await g.click(await e.findByRole("button",{name:"Change first"})),await t(await e.findByLabelText("Title")).toHaveValue("Billing migration kickoff"),await t(e.getByLabelText("Location")).toHaveValue("Room Noord"),await t(e.getByLabelText("Date")).toHaveValue("2026-06-11")}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [suggestion()]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByLabelText("Title")).toHaveValue("Billing migration kickoff");
    await expect(canvas.getByLabelText("Location")).toHaveValue("Room Noord");
    await expect(canvas.getByLabelText("Date")).toHaveValue("2026-06-11");
    await expect(canvas.getByRole("button", {
      name: "Add"
    })).toBeVisible();
  }
}`,...s.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [suggestion({
      dtStart: "2026-06-11T09:00:00+00:00",
      dtEnd: "2026-06-11T10:00:00+00:00",
      endsAtUtc: "2026-06-11T10:00:00Z",
      zoneCertainty: "Ambiguous"
    })]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByLabelText("Start time")).toHaveValue("09:00");
    await expect(canvas.getByText(/named a time zone nothing could resolve/)).toBeVisible();
  }
}`,...c.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    pending: []
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/no longer waiting on you/)).toBeVisible();
  }
}`,...m.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [suggestion()]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const title = await canvas.findByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.click(canvas.getByRole("button", {
      name: "Add"
    }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Give the event a title");
  }
}`,...l.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [suggestion()],
    openedFrom: "card"
  },
  globals: {
    viewport: {
      value: "desktop"
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", {
      name: "Change first"
    }));
    await expect(await canvas.findByLabelText("Title")).toHaveValue("Billing migration kickoff");
    await expect(canvas.getByLabelText("Location")).toHaveValue("Room Noord");
    await expect(canvas.getByLabelText("Date")).toHaveValue("2026-06-11");
  }
}`,...p.parameters?.docs?.source}}};const Me=["SeededFromTheMail","ZoneNobodyCouldPlace","NoLongerWaiting","SaysWhatIsMissing","OpenedFromTheWaitingCard"];export{m as NoLongerWaiting,p as OpenedFromTheWaitingCard,l as SaysWhatIsMissing,s as SeededFromTheMail,c as ZoneNobodyCouldPlace,Me as __namedExportsOrder,De as default};
