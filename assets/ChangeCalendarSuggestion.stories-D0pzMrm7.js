import{j as n}from"./iframe-DcQUd8TX.js";import{b as o,a as u,c as x}from"./calendar-story-fixtures-BjKMJLHR.js";import{a2 as b,a9 as T}from"./useCalendarEvents-BeHD-rBK.js";import{M as w,P as f}from"./ChangeCalendarSuggestion-m5TSJxcC.js";import{C as v,j as s}from"./calendar-story-server-Bc94aWY3.js";import"./preload-helper-PPVm8Dsz.js";import"./window-d5CweQa1.js";import"./schemas-KRodOHJj.js";import"./nav-link-surface-9i5M-1YO.js";import"./cn-IyxL_b2c.js";import"./index-CsGyoAsy.js";import"./index-CcGK8Ayw.js";import"./wizard-steps-M1TSt1Tg.js";import"./filter-rule-CPGV50Cj.js";import"./useMediaQuery-BxM-mKPN.js";import"./mailbox-name-CfEfTTjc.js";import"./use-match-media-A4L6YQ7p.js";import"./folder-role-DsQBKQJT.js";import"./mails-BngzTP1v.js";import"./createLucideIcon-cebxmw7o.js";import"./file-text-COXiiiRf.js";import"./inbox-DL4_G7mX.js";import"./octagon-alert-zMGBmHaI.js";import"./send-CdgSwpqV.js";import"./star-DImUQykP.js";import"./trash-zoajb397.js";import"./folder-tree-lS__Eg2V.js";import"./react-query.gen-CXxwWB4H.js";import"./client.gen-84yaupxO.js";import"./instance-DcbrR06W.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";import"./agenda-time-BSnlf1Hq.js";import"./agenda-window-CB2TKzXm.js";import"./calendar-failure-note-euoNT4hr.js";import"./triangle-alert-D3TypQHQ.js";import"./calendar-suggestion-list-CTB5OByg.js";import"./sparkles-6BVoC7Xf.js";import"./event-suggestion-card-Dk3tRDI7.js";import"./globe-K37jBVn1.js";import"./mail-BrYjS5O1.js";import"./plus-DotRTQVk.js";import"./x-BQ0EIaQU.js";import"./blocked-reason-Dhiqqjai.js";import"./button-BBLZgXZ0.js";import"./calendar-clash-strip-CIzRtZv9.js";import"./check-BqAyOwhW.js";import"./calendar-days-BvElqgM_.js";import"./map-pin-CMyDo7I7.js";import"./pencil-BCTpUb9F.js";import"./calendar-color-CqvBY603.js";import"./circle-question-mark-rqWTPqHx.js";import"./repeat-2uSzHqLw.js";import"./input-5ojh7mnW.js";import"./select-CxpMJ3Ju.js";import"./chevron-down-f5ORy7GY.js";import"./ErrorState-mGhwBDsX.js";import"./circle-alert-CGF2Gdx6.js";import"./useMutation-BYrMMOWv.js";import"./list-pages-BCUbyyea.js";import"./bug-report-C4qup25A.js";import"./runtime-config-DBlvo6KV.js";import"./client-960UL7UN.js";import"./api-vk2Vs72t.js";const{expect:t,userEvent:g,within:r}=__STORYBOOK_MODULE_TEST__,y=e=>a=>{const i=new URL(a.url);return i.pathname.endsWith("/calendars")?s({items:x}):i.pathname.endsWith("/calendar-suggestions")?s({items:e}):i.pathname.endsWith("/accept")?s({...e[0],state:"Accepted"}):s({items:[]})};function h(){const{changeSuggestionFirst:e,closeToView:a}=b(),i=T();return n.jsxs("div",{className:"flex h-dvh bg-canvas",children:[n.jsx(f,{onChangeFirst:e}),n.jsx("div",{className:"min-w-0 flex-1 border-l border-line",children:i!==void 0&&n.jsx(w,{suggestionId:i,onClose:a})})]})}function B({pending:e,openedFrom:a="address"}){return a==="card"?n.jsx(v,{entry:u,server:y(e),pane:n.jsx(h,{})}):n.jsx("div",{className:"h-dvh max-w-2xl border-l border-line bg-canvas",children:n.jsx(v,{entry:`${u}/suggestion/${o.suggestionId}`,server:y(e),pane:n.jsx(w,{suggestionId:o.suggestionId,onClose:()=>{}})})})}const _a={title:"Playground/Shipped/Calendar/Change a suggestion first",component:B,parameters:{layout:"fullscreen"}},c={args:{pending:[o]},play:async({canvasElement:e})=>{const a=r(e);await t(await a.findByLabelText("Title")).toHaveValue("Billing migration kickoff"),await t(a.getByLabelText("Location")).toHaveValue("Room Noord"),await t(a.getByLabelText("Date")).toHaveValue("2026-06-11"),await t(a.getByRole("button",{name:"Add"})).toBeVisible()}},l={args:{pending:[{...o,dtStart:"2026-06-11T09:00:00+00:00",dtEnd:"2026-06-11T10:00:00+00:00",endsAtUtc:"2026-06-11T10:00:00Z",zoneCertainty:"Ambiguous"}]},play:async({canvasElement:e})=>{const a=r(e);await t(await a.findByLabelText("Start time")).toHaveValue("09:00"),await t(a.getByText(/named a time zone nothing could resolve/)).toBeVisible()}},m={args:{pending:[]},play:async({canvasElement:e})=>{const a=r(e);await t(await a.findByText(/no longer waiting on you/)).toBeVisible()}},p={args:{pending:[o]},play:async({canvasElement:e})=>{const a=r(e),i=await a.findByLabelText("Title");await g.clear(i),await g.click(a.getByRole("button",{name:"Add"})),await t(await a.findByRole("alert")).toHaveTextContent("Give the event a title")}},d={args:{pending:[o],openedFrom:"card"},globals:{viewport:{value:"desktop"}},play:async({canvasElement:e})=>{const a=r(e);await g.click(await a.findByRole("button",{name:"Change first"})),await t(await a.findByLabelText("Title")).toHaveValue("Billing migration kickoff"),await t(a.getByLabelText("Location")).toHaveValue("Room Noord"),await t(a.getByLabelText("Date")).toHaveValue("2026-06-11")}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [billingSuggestion]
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
}`,...c.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [{
      ...billingSuggestion,
      dtStart: "2026-06-11T09:00:00+00:00",
      dtEnd: "2026-06-11T10:00:00+00:00",
      endsAtUtc: "2026-06-11T10:00:00Z",
      zoneCertainty: "Ambiguous"
    }]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByLabelText("Start time")).toHaveValue("09:00");
    await expect(canvas.getByText(/named a time zone nothing could resolve/)).toBeVisible();
  }
}`,...l.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    pending: []
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/no longer waiting on you/)).toBeVisible();
  }
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [billingSuggestion]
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
}`,...p.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    pending: [billingSuggestion],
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
}`,...d.parameters?.docs?.source}}};const Fa=["SeededFromTheMail","ZoneNobodyCouldPlace","NoLongerWaiting","SaysWhatIsMissing","OpenedFromTheWaitingCard"];export{m as NoLongerWaiting,d as OpenedFromTheWaitingCard,p as SaysWhatIsMissing,c as SeededFromTheMail,l as ZoneNobodyCouldPlace,Fa as __namedExportsOrder,_a as default};
