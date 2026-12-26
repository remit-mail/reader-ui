import{r as H,j as s}from"./iframe-CupnK-LR.js";import{a as _}from"./notice-place-CvJ6_FIs.js";import{P as D}from"./page-banner-petLGnzI.js";import{S as N}from"./side-panel-BKVDYsmJ.js";import{B as j}from"./button-DpGhY1ZP.js";import{I as F}from"./input-DrBwMY7X.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./useTransitionStatus-CWLIKhNz.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./button-link-D9aA2oKO.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./alert-CUDljE4a.js";import"./index-BFE4cMjq.js";import"./overlay-scope-CKKTfPOi.js";import"./RightPanel-BFk7Dsp0.js";import"./pane-CLwQT48q.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./useTimeout-CWJpFayL.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";import"./useLabelableId-D3YjW1W8.js";import"./useValueChanged-CsFUmF2L.js";const{expect:o,screen:c,userEvent:U,waitFor:W,within:A}=__STORYBOOK_MODULE_TEST__;function L({entries:e}){const[r,d]=H.useState(e);return s.jsxs("div",{className:"flex h-dvh flex-col bg-background",children:[s.jsx(D,{entries:r,onDismiss:a=>d(m=>m.filter(O=>O.id!==a))}),s.jsx("main",{className:"min-h-0 flex-1 border-t border-border p-4 text-sm text-muted-foreground",children:"The page keeps its place under the banner."})]})}const t=e=>({entries:[{id:e.title,...e}]}),He={title:"Design System/Feedback/PageBanner",component:L,parameters:{layout:"fullscreen"}},n="https://github.com/remit-mail/reader/issues/new?title=Spellcheck+stopped",p={name:"Error",args:t({severity:"error",title:"Couldn't move message",detail:"Connection reset by peer",reportHref:n})},h={args:t({severity:"error",title:"Couldn't move message",reportHref:n})},g={args:t({severity:"error",title:"Couldn't report this message as spam",detail:"This account has no Junk folder. Create one named Junk or Spam in your mail provider, then report this message again.",reportHref:n})},u={args:t({severity:"error",title:"Couldn't report this message as spam",detail:"The mail server did not answer.",reportHref:n})},y={args:t({severity:"error",title:"Couldn't check this message again",detail:"Quarterly report: a move is still settling. Remit will retry it once the move lands.",reportHref:n,onRetry:()=>{}})},v={args:t({severity:"warning",title:"Draft saved locally",detail:"The server did not answer, so this draft has not been uploaded."})},i={args:t({severity:"warning",title:"Spellcheck stopped",detail:"Spellcheck for en is off: the checker could not start. Your browser is checking this message instead. Failed to fetch dynamically imported module.",action:{kind:"link",label:"Report this",href:n}})},f={args:t({severity:"warning",title:"Couldn't delete this message yet",detail:"It is still being moved on the mail server. Try again in a moment."})},w={args:t({severity:"warning",title:"Couldn't delete 4 messages yet",detail:"An earlier move never finished, so where this message sits is unknown. Sync the folder, then delete it again."})},b={name:"With Action Link (dark)",parameters:{theme:"dark"},args:i.args},l={args:{entries:[{id:"a",severity:"error",title:"Couldn't move message",detail:"Connection reset by peer",reportHref:n},{id:"b",severity:"warning",title:"Draft saved locally",detail:"The server did not answer, so this draft is not uploaded."}]}},x={...l,tags:["!dev"],play:async({canvasElement:e})=>{const r=A(e);await o(r.getByText("1 more after this one")).toBeVisible(),await o(r.getByText("Couldn't move message")).toBeVisible(),await U.click(r.getByRole("button",{name:"Dismiss"})),await o(r.getByText("Draft saved locally")).toBeVisible()}},R={globals:{viewport:{value:"mobile",isRotated:!1}},args:t({severity:"error",title:"Couldn't delete 230 messages",detail:"The mail server did not answer.",onRetry:()=>{}})},C={globals:{viewport:{value:"mobile",isRotated:!1}},args:t({severity:"warning",title:"Draft saved locally"})},T={globals:{viewport:{value:"mobile",isRotated:!1}},args:t({severity:"error",title:"Couldn't check 120 of 120 messages again",detail:Array.from({length:120},(e,r)=>`Quarterly report ${r+1}`).join(", "),reportHref:n,onRetry:()=>{}}),play:async({canvasElement:e})=>{const r=A(e).getByRole("button",{name:"Try again"});await o(r.getBoundingClientRect().bottom).toBeLessThan(window.innerHeight),await o(c.getByLabelText("Notifications").getBoundingClientRect().height).toBeLessThan(window.innerHeight/2)}},P=(e,r=1)=>({globals:{viewport:{value:"mobile",isRotated:!1}},args:t({severity:"error",title:"Couldn't save calendar",detail:"The calendar server did not answer."}),render:d=>s.jsxs(_,{children:[s.jsx(L,{...d}),s.jsx(N,{open:!0,onClose:()=>{},title:"Edit calendar",phone:e,footer:s.jsx(j,{children:"Save"}),children:Array.from({length:r},(a,m)=>`Name ${m+1}`).map(a=>s.jsx(F,{"aria-label":a,placeholder:a},a))})]}),play:async()=>{const d=await c.findByRole("region",{name:"Notifications"}),a=c.getByRole("button",{name:"Save"}),m=c.getByRole("button",{name:"Close"});await W(async()=>{const{top:O,bottom:E}=d.getBoundingClientRect();await o(E).toBeLessThanOrEqual((e==="page"?a:m).getBoundingClientRect().top),await o(O).toBeGreaterThanOrEqual(0)})}}),k=P("page"),S=P("sheet"),B={...P("sheet",30),play:async()=>{const e=await c.findByRole("region",{name:"Notifications"});await o(e.offsetHeight+c.getByRole("dialog").offsetHeight).toBeLessThanOrEqual(window.innerHeight)}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "Error",
  args: banner({
    severity: "error",
    title: "Couldn't move message",
    detail: "Connection reset by peer",
    reportHref: REPORT_URL
  })
}`,...p.parameters?.docs?.source},description:{story:"A mutation that failed, with the reason underneath and a way out.",...p.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't move message",
    reportHref: REPORT_URL
  })
}`,...h.parameters?.docs?.source},description:{story:"Nothing more to say than the title — the report link still stands.",...h.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't report this message as spam",
    detail: "This account has no Junk folder. Create one named Junk or Spam in your mail provider, then report this message again.",
    reportHref: REPORT_URL
  })
}`,...g.parameters?.docs?.source},description:{story:`Report spam failing because the account has nowhere to file it. The reason
names the folder and the fix, so this one is actionable without the report
link — which is offered anyway, because the user should not have to decide.`,...g.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't report this message as spam",
    detail: "The mail server did not answer.",
    reportHref: REPORT_URL
  })
}`,...u.parameters?.docs?.source},description:{story:`Report spam failing on a message under the spam warning banner, which stays
in place.`,...u.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't check this message again",
    detail: "Quarterly report: a move is still settling. Remit will retry it once the move lands.",
    reportHref: REPORT_URL,
    onRetry: () => undefined
  })
}`,...y.parameters?.docs?.source},description:{story:`A Check again on one message that failed with a retryable code. The banner
still says what failed; Try again re-runs the check and dismisses it.`,...y.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Draft saved locally",
    detail: "The server did not answer, so this draft has not been uploaded."
  })
}`,...v.parameters?.docs?.source},description:{story:"Something degraded rather than broke.",...v.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Spellcheck stopped",
    detail: "Spellcheck for en is off: the checker could not start. Your browser is checking this message instead. Failed to fetch dynamically imported module.",
    action: {
      kind: "link",
      label: "Report this",
      href: REPORT_URL
    }
  })
}`,...i.parameters?.docs?.source},description:{story:`The spellchecker stopping (#707): the writer cannot fix this one, so the
banner says what stopped, what is happening instead, and offers the report
already filled in.`,...i.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Couldn't delete this message yet",
    detail: "It is still being moved on the mail server. Try again in a moment."
  })
}`,...f.parameters?.docs?.source},description:{story:`A delete refused because the message is still being moved on the mail server
(#845). Transient: the same press works once the move confirms, so the copy
says so rather than sending the user off to report a bug.`,...f.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Couldn't delete 4 messages yet",
    detail: "An earlier move never finished, so where this message sits is unknown. Sync the folder, then delete it again."
  })
}`,...w.parameters?.docs?.source},description:{story:`The same refusal after the move gave up without confirming. Waiting will
never clear this one, so the remedy is a resync instead.`,...w.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "With Action Link (dark)",
  parameters: {
    theme: "dark"
  },
  args: WithActionLink.args
}`,...b.parameters?.docs?.source},description:{story:"The action link on the dark theme.",...b.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    entries: [{
      id: "a",
      severity: "error",
      title: "Couldn't move message",
      detail: "Connection reset by peer",
      reportHref: REPORT_URL
    }, {
      id: "b",
      severity: "warning",
      title: "Draft saved locally",
      detail: "The server did not answer, so this draft is not uploaded."
    }]
  }
}`,...l.parameters?.docs?.source},description:{story:"Banners never stack. The error shows before the newer warning.",...l.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  ...Several,
  tags: ["!dev"],
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("1 more after this one")).toBeVisible();
    await expect(canvas.getByText("Couldn't move message")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", {
      name: "Dismiss"
    }));
    await expect(canvas.getByText("Draft saved locally")).toBeVisible();
  }
}`,...x.parameters?.docs?.source}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  },
  args: banner({
    severity: "error",
    title: "Couldn't delete 230 messages",
    detail: "The mail server did not answer.",
    onRetry: () => undefined
  })
}`,...R.parameters?.docs?.source},description:{story:"On a phone the cross and Try again are 44px, and one line keeps the cross inside.",...R.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  },
  args: banner({
    severity: "warning",
    title: "Draft saved locally"
  })
}`,...C.parameters?.docs?.source}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "mobile",
      isRotated: false
    }
  },
  args: banner({
    severity: "error",
    title: "Couldn't check 120 of 120 messages again",
    detail: Array.from({
      length: 120
    }, (_, index) => \`Quarterly report \${index + 1}\`).join(", "),
    reportHref: REPORT_URL,
    onRetry: () => undefined
  }),
  play: async ({
    canvasElement
  }) => {
    const retry = within(canvasElement).getByRole("button", {
      name: "Try again"
    });
    await expect(retry.getBoundingClientRect().bottom).toBeLessThan(window.innerHeight);
    await expect(screen.getByLabelText("Notifications").getBoundingClientRect().height).toBeLessThan(window.innerHeight / 2);
  }
}`,...T.parameters?.docs?.source},description:{story:"A reason that names many emails scrolls, and the way out stays on the screen.",...T.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:'panel("page")',...k.parameters?.docs?.source},description:{story:"A panel that fills the phone holds the notice right above its buttons.",...k.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:'panel("sheet")',...S.parameters?.docs?.source},description:{story:"Over the dimmed page, right above the sheet.",...S.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  ...panel("sheet", 30),
  play: async () => {
    const notice = await screen.findByRole("region", {
      name: "Notifications"
    });
    // Heights, because the sheet is still on its way up.
    await expect(notice.offsetHeight + screen.getByRole("dialog").offsetHeight).toBeLessThanOrEqual(window.innerHeight);
  }
}`,...B.parameters?.docs?.source},description:{story:"A sheet that would fill the screen leaves room for the whole notice.",...B.parameters?.docs?.description}}};const _e=["Failed","NoDetail","NoJunkFolder","ReportSpamFailed","CheckAgainRetryable","Warning","WithActionLink","PlacementInFlight","PlacementUnverified","WithActionLinkDark","Several","DismissShowsTheNext","OnThePhone","OneLineOnThePhone","LongReason","InAPanelOnThePhone","AboveASheetOnThePhone","AboveATallSheetOnThePhone"];export{S as AboveASheetOnThePhone,B as AboveATallSheetOnThePhone,y as CheckAgainRetryable,x as DismissShowsTheNext,p as Failed,k as InAPanelOnThePhone,T as LongReason,h as NoDetail,g as NoJunkFolder,R as OnThePhone,C as OneLineOnThePhone,f as PlacementInFlight,w as PlacementUnverified,u as ReportSpamFailed,l as Several,v as Warning,i as WithActionLink,b as WithActionLinkDark,_e as __namedExportsOrder,He as default};
