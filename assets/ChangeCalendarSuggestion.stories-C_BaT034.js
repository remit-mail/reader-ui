import{j as n}from"./iframe-BA_n3tO2.js";import{a2 as T,a9 as f}from"./useCalendarEvents-B8R0ygyh.js";import{y as x,P as B}from"./ChangeCalendarSuggestion-BgauxyTE.js";import{a as v,c as b}from"./calendar-story-fixtures-nudx2Ft_.js";import{C as y,j as r}from"./calendar-story-server-BlSxa7bV.js";import"./preload-helper-PPVm8Dsz.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./nav-link-surface-4uCmf5Ch.js";import"./cn-IyxL_b2c.js";import"./index-ByzRa4Kz.js";import"./index-Di2JBkDE.js";import"./wizard-steps-M1TSt1Tg.js";import"./filter-rule-CPGV50Cj.js";import"./useMediaQuery-DwLSj2Bc.js";import"./mailbox-name-CfEfTTjc.js";import"./use-match-media-DdacWI6f.js";import"./folder-role-DtUq4oPo.js";import"./folder-tree-lS__Eg2V.js";import"./inbox-Dcy7lFhm.js";import"./createLucideIcon-AWDdwIHk.js";import"./file-text-DDNTtgxT.js";import"./send-C_KRLMXU.js";import"./mails-CtzaYRkI.js";import"./octagon-alert-C3zv1g_Q.js";import"./trash-B_1UmyUl.js";import"./star-CeKgwdAj.js";import"./react-query.gen-DZsXYsuo.js";import"./client.gen-84yaupxO.js";import"./instance-DcbrR06W.js";import"./app-info-OFg2FO6R.js";import"./pwa-update-D9VZHS8J.js";import"./agenda-time-BSnlf1Hq.js";import"./agenda-window-CB2TKzXm.js";import"./calendar-failure-note-CPxEgl0d.js";import"./triangle-alert-AoszaXZT.js";import"./calendar-suggestion-list-CtA9XsZJ.js";import"./sparkles-Db7zm0Gp.js";import"./event-suggestion-card-BOZKrHlz.js";import"./blocked-reason-JuMUcLBf.js";import"./button-D7MWQNk6.js";import"./x-D1_Vh8Dq.js";import"./mail-BEfEEkO9.js";import"./globe-DW9vUlOs.js";import"./plus-BtIJRKTh.js";import"./calendar-clash-strip-BeNUBTsB.js";import"./check-BWeVqyGW.js";import"./calendar-event-sidebar-Bb6VJAPM.js";import"./calendar-guests-DiASsDmp.js";import"./calendar-event-popup-CVnbT2Cc.js";import"./calendar-color-CqvBY603.js";import"./pencil-CrjF_qif.js";import"./map-pin-tg2N5AFd.js";import"./calendar-days-BXX2rDYX.js";import"./circle-question-mark-CWHuXJYj.js";import"./event-editor-CvKmbxUI.js";import"./input-DXk7H6a0.js";import"./select-BSH-di4C.js";import"./chevron-down-C3zh1iBz.js";import"./chevron-right-0S7WzfdF.js";import"./repeat-DLovFRXf.js";import"./ErrorState-DSKvKD0W.js";import"./circle-alert-DdEXuE_m.js";import"./useMutation-CkEQt1Yi.js";import"./list-pages-BCUbyyea.js";import"./bug-report-DOcZ9nUF.js";import"./request-breadcrumbs-d-JFnrHf.js";import"./queryClient-B61_qquP.js";import"./client-D1nDSSAh.js";import"./api-f91tCyDc.js";import"./network-error-tuI5IsFH.js";const{expect:t,userEvent:g,within:o}=__STORYBOOK_MODULE_TEST__,u="cccccccc-cccc-4ccc-8ccc-cccccccccccc",d=(a={})=>({suggestionId:u,accountConfigId:"cfg-1",messageId:"msg-1",bodyPartId:"part-1",icalUid:"uid-kickoff",sequence:0,method:"Request",source:"IcalendarPart",state:"Pending",summary:"Billing migration kickoff",dtStart:"2026-06-11T14:00:00+02:00",dtEnd:"2026-06-11T15:00:00+02:00",endsAtUtc:"2026-06-11T13:00:00Z",allDay:!1,location:"Room Noord",organizer:"priya@example.invalid",zoneCertainty:"Explicit",acceptedCalendarObjectId:"",supersededByMessageId:"",supersededByThreadId:"",createdAt:0,updatedAt:0,answerOvertakenBy:"None",...a}),w=a=>e=>{const i=new URL(e.url);return i.pathname.endsWith("/calendars")?r({items:b}):i.pathname.endsWith("/calendar-suggestions")?r({items:a}):i.pathname.endsWith("/accept")?r({...a[0],state:"Accepted"}):r({items:[]})};function h(){const{changeSuggestionFirst:a,closeToView:e}=T(),i=f();return n.jsxs("div",{className:"flex h-dvh bg-canvas",children:[n.jsx(B,{onChangeFirst:a}),n.jsx("div",{className:"min-w-0 flex-1 border-l border-line",children:i!==void 0&&n.jsx(x,{suggestionId:i,onClose:e})})]})}function E({pending:a,openedFrom:e="address"}){return e==="card"?n.jsx(y,{entry:v,server:w(a),pane:n.jsx(h,{})}):n.jsx("div",{className:"h-dvh max-w-2xl border-l border-line bg-canvas",children:n.jsx(y,{entry:`${v}/suggestion/${u}`,server:w(a),pane:n.jsx(x,{suggestionId:u,onClose:()=>{}})})})}const ze={title:"Playground/Shipped/Calendar/Change a suggestion first",component:E,parameters:{layout:"fullscreen"}},s={args:{pending:[d()]},play:async({canvasElement:a})=>{const e=o(a);await t(await e.findByLabelText("Title")).toHaveValue("Billing migration kickoff"),await t(e.getByLabelText("Location")).toHaveValue("Room Noord"),await t(e.getByLabelText("Date")).toHaveValue("2026-06-11"),await t(e.getByRole("button",{name:"Add"})).toBeVisible()}},c={args:{pending:[d({dtStart:"2026-06-11T09:00:00+00:00",dtEnd:"2026-06-11T10:00:00+00:00",endsAtUtc:"2026-06-11T10:00:00Z",zoneCertainty:"Ambiguous"})]},play:async({canvasElement:a})=>{const e=o(a);await t(await e.findByLabelText("Start time")).toHaveValue("09:00"),await t(e.getByText(/named a time zone nothing could resolve/)).toBeVisible()}},m={args:{pending:[]},play:async({canvasElement:a})=>{const e=o(a);await t(await e.findByText(/no longer waiting on you/)).toBeVisible()}},l={args:{pending:[d()]},play:async({canvasElement:a})=>{const e=o(a),i=await e.findByLabelText("Title");await g.clear(i),await g.click(e.getByRole("button",{name:"Add"})),await t(await e.findByRole("alert")).toHaveTextContent("Give the event a title")}},p={args:{pending:[d()],openedFrom:"card"},globals:{viewport:{value:"desktop"}},play:async({canvasElement:a})=>{const e=o(a);await g.click(await e.findByRole("button",{name:"Change first"})),await t(await e.findByLabelText("Title")).toHaveValue("Billing migration kickoff"),await t(e.getByLabelText("Location")).toHaveValue("Room Noord"),await t(e.getByLabelText("Date")).toHaveValue("2026-06-11")}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...p.parameters?.docs?.source}}};const De=["SeededFromTheMail","ZoneNobodyCouldPlace","NoLongerWaiting","SaysWhatIsMissing","OpenedFromTheWaitingCard"];export{m as NoLongerWaiting,p as OpenedFromTheWaitingCard,l as SaysWhatIsMissing,s as SeededFromTheMail,c as ZoneNobodyCouldPlace,De as __namedExportsOrder,ze as default};
