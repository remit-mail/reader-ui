import{r as D,j as o}from"./iframe-wrmODriB.js";import{u as Y,a as z}from"./notice-place-DAi8IUt5.js";import{r as Q}from"./stateAttributesMapping-D--T85Cb.js";import{c as K}from"./cn-9uPUWyqs.js";import{B as G}from"./button-link-DiBkZBzz.js";import{S as X}from"./failure-alert-CNfo3E6S.js";import{S as Z}from"./side-panel-B4Yx6fUG.js";import{B as ee}from"./button-C3pL_-zL.js";import{I as te}from"./input-Dl-F1azk.js";import"./preload-helper-PPVm8Dsz.js";import"./layout-breakpoints-B9fiK4Ag.js";import"./use-match-media-BpMfV3et.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./overlay-scope-CbKwjTvH.js";import"./RightPanel-BdzWwm40.js";import"./pane-CLwQT48q.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";import"./useLabelableId-DZG7i3L4.js";import"./useValueChanged-BhDj7db-.js";const re=150,se=({height:t,scale:e})=>{const s=window.innerHeight-t*e;return s>re?s:0},oe=t=>{for(let e=t.parentElement;e;e=e.parentElement)if(e.scrollHeight>e.clientHeight&&/auto|scroll/.test(getComputedStyle(e).overflowY))return e},ae=t=>{if(t.matches("input"))return t.getBoundingClientRect();const e=window.getSelection();if(t.matches("textarea")||!e?.focusNode||!t.contains(e.focusNode))return;const[s]=e.getRangeAt(0).getClientRects();if(s)return s;const{focusNode:r}=e;return r instanceof Element?r.getBoundingClientRect():void 0},ne=()=>D.useCallback(t=>{const e=window.visualViewport;if(!t||!e)return;const s=Number.parseFloat(getComputedStyle(t).paddingBottom);let r;const n=()=>{const{height:l,offsetTop:d}=e,f=t.getBoundingClientRect().bottom-(d+l),c=Math.min(f,se(e));return t.style.paddingBottom=c>0?`${s+c}px`:"",c>0},i=()=>{r&&(r.style.scrollPaddingBottom=""),r=void 0;const l=document.activeElement;if(!n()||!l||(r=oe(l),!r))return;const{top:d}=t.getBoundingClientRect(),f=r.getBoundingClientRect().bottom;r.style.scrollPaddingBottom=`${Math.max(0,f-d)}px`;const c=ae(l);c&&c.bottom>d&&r.scrollBy(0,c.bottom-d)};return i(),e.addEventListener("resize",i),e.addEventListener("scroll",n),()=>{r&&(r.style.scrollPaddingBottom=""),e.removeEventListener("resize",i),e.removeEventListener("scroll",n)}},[]),ie=["error","warning"],le=400,ce=t=>{const e=document.createElement("div");e.style.height=`${t.offsetHeight}px`,t.before(e),setTimeout(()=>e.remove(),le)};function W({entries:t,onDismiss:e}){const s=Y(t.length>0),[r]=ie.flatMap(H=>t.filter(({severity:$})=>$===H).reverse()),n=ne(),i=D.useRef(null);if(!r)return null;const{id:l,severity:d,title:f,detail:c,action:O,reportHref:J,onRetry:F}=r,A=t.length-1,I=()=>{const H=i.current?.closest("section");s&&H&&A===0&&ce(H),e(l)},M=F&&(()=>{I(),F()}),U=o.jsx("section",{ref:n,"aria-label":"Notifications",className:K("p-2 desktop:pointer-events-none desktop:fixed desktop:inset-x-0 desktop:top-0 desktop:z-[60] desktop:pt-[calc(0.5rem+env(safe-area-inset-top,0px))] desktop:pb-0",!s&&"order-last pb-[max(0.5rem,env(safe-area-inset-bottom,0px))]"),children:o.jsx(X,{ref:i,severity:d,title:f,error:c,onRetry:M,retryLabel:r.retryLabel??"Try again",reportHref:d==="error"?J:void 0,onDismiss:I,className:"pointer-events-auto mx-auto max-w-2xl shadow-lg",children:(O||A>0)&&o.jsxs(o.Fragment,{children:[O&&o.jsx(G,{size:"sm",variant:"link",className:"min-h-11 px-0 text-current desktop:min-h-7",href:O.href,target:"_blank",rel:"noopener noreferrer",children:O.label}),A>0&&o.jsxs("span",{className:"text-xs text-muted-foreground",children:[A," more after this one"]})]})},l)});return s?Q.createPortal(U,s):U}W.__docgenInfo={description:`The page-wide banner. It is for what went wrong: an action that worked shows in
the page itself. Banners never stack: one shows at a time and says how many wait
behind it.

On a desktop it lies over the top of the page. A phone has no room to spare
there, so it sits in the \`NoticePlace\` of what lies on top, or at the foot of the
page around it, and above the keyboard while that is open. Either way nothing
moves when it comes or goes, and a failure raised from an open sheet or panel is
seen.`,methods:[],displayName:"PageBanner",props:{entries:{required:!0,tsType:{name:"Array",elements:[{name:"PageBannerEntry"}],raw:"PageBannerEntry[]"},description:`Oldest first. Errors show before warnings. Of one severity the newest shows
first.`},onDismiss:{required:!0,tsType:{name:"signature",type:"function",raw:"(id: string) => void",signature:{arguments:[{type:{name:"string"},name:"id"}],return:{name:"void"}}},description:""}}};const{expect:m,screen:u,userEvent:de,waitFor:me,within:V}=__STORYBOOK_MODULE_TEST__;function q({entries:t}){const[e,s]=D.useState(t);return o.jsxs("div",{className:"flex h-dvh flex-col bg-background",children:[o.jsx(W,{entries:e,onDismiss:r=>s(n=>n.filter(i=>i.id!==r))}),o.jsx("main",{className:"min-h-0 flex-1 border-t border-border p-4 text-sm text-muted-foreground",children:"The page keeps its place under the banner."})]})}const a=t=>({entries:[{id:t.title,...t}]}),rt={title:"Design System/Feedback/PageBanner",component:q,parameters:{layout:"fullscreen"}},p="https://github.com/remit-mail/reader/issues/new?title=Spellcheck+stopped",y={name:"Error",args:a({severity:"error",title:"Couldn't move message",detail:"Connection reset by peer",reportHref:p})},v={args:a({severity:"error",title:"Couldn't move message",reportHref:p})},w={args:a({severity:"error",title:"Couldn't report this message as spam",detail:"This account has no Junk folder. Create one named Junk or Spam in your mail provider, then report this message again.",reportHref:p})},b={args:a({severity:"error",title:"Couldn't report this message as spam",detail:"The mail server did not answer.",reportHref:p})},R={args:a({severity:"error",title:"Couldn't check this message again",detail:"Quarterly report: a move is still settling. Remit will retry it once the move lands.",reportHref:p,onRetry:()=>{}})},T={args:a({severity:"warning",title:"Draft saved locally",detail:"The server did not answer, so this draft has not been uploaded."})},h={args:a({severity:"warning",title:"Spellcheck stopped",detail:"Spellcheck for en is off: the checker could not start. Your browser is checking this message instead. Failed to fetch dynamically imported module.",action:{kind:"link",label:"Report this",href:p}})},k={args:a({severity:"warning",title:"Couldn't delete this message yet",detail:"It is still being moved on the mail server. Try again in a moment."})},x={args:a({severity:"warning",title:"Couldn't delete 4 messages yet",detail:"An earlier move never finished, so where this message sits is unknown. Sync the folder, then delete it again."})},B={name:"With Action Link (dark)",parameters:{theme:"dark"},args:h.args},g={args:{entries:[{id:"a",severity:"error",title:"Couldn't move message",detail:"Connection reset by peer",reportHref:p},{id:"b",severity:"warning",title:"Draft saved locally",detail:"The server did not answer, so this draft is not uploaded."}]}},N={...g,tags:["!dev"],play:async({canvasElement:t})=>{const e=V(t);await m(e.getByText("1 more after this one")).toBeVisible(),await m(e.getByText("Couldn't move message")).toBeVisible(),await de.click(e.getByRole("button",{name:"Dismiss"})),await m(e.getByText("Draft saved locally")).toBeVisible()}},S={globals:{viewport:{value:"mobile",isRotated:!1}},args:a({severity:"error",title:"Couldn't delete 230 messages",detail:"The mail server did not answer.",onRetry:()=>{}})},_={globals:{viewport:{value:"mobile",isRotated:!1}},args:a({severity:"warning",title:"Draft saved locally"})},C={globals:{viewport:{value:"mobile",isRotated:!1}},args:a({severity:"error",title:"Couldn't check 120 of 120 messages again",detail:Array.from({length:120},(t,e)=>`Quarterly report ${e+1}`).join(", "),reportHref:p,onRetry:()=>{}}),play:async({canvasElement:t})=>{const e=V(t).getByRole("button",{name:"Try again"});await m(e.getBoundingClientRect().bottom).toBeLessThan(window.innerHeight),await m(u.getByLabelText("Notifications").getBoundingClientRect().height).toBeLessThan(window.innerHeight/2)}},j=(t,e=1)=>({globals:{viewport:{value:"mobile",isRotated:!1}},args:a({severity:"error",title:"Couldn't save calendar",detail:"The calendar server did not answer."}),render:s=>o.jsxs(z,{children:[o.jsx(q,{...s}),o.jsx(Z,{open:!0,onClose:()=>{},title:"Edit calendar",phone:t,footer:o.jsx(ee,{children:"Save"}),children:Array.from({length:e},(r,n)=>`Name ${n+1}`).map(r=>o.jsx(te,{"aria-label":r,placeholder:r},r))})]}),play:async()=>{const s=await u.findByRole("region",{name:"Notifications"}),r=u.getByRole("button",{name:"Save"}),n=u.getByRole("button",{name:"Close"});await me(async()=>{const{top:i,bottom:l}=s.getBoundingClientRect();await m(l).toBeLessThanOrEqual((t==="page"?r:n).getBoundingClientRect().top),await m(i).toBeGreaterThanOrEqual(0)})}}),E=j("page"),P=j("sheet"),L={...j("sheet",30),play:async()=>{const t=await u.findByRole("region",{name:"Notifications"});await m(t.offsetHeight+u.getByRole("dialog").offsetHeight).toBeLessThanOrEqual(window.innerHeight)}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "Error",
  args: banner({
    severity: "error",
    title: "Couldn't move message",
    detail: "Connection reset by peer",
    reportHref: REPORT_URL
  })
}`,...y.parameters?.docs?.source},description:{story:"A mutation that failed, with the reason underneath and a way out.",...y.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't move message",
    reportHref: REPORT_URL
  })
}`,...v.parameters?.docs?.source},description:{story:"Nothing more to say than the title — the report link still stands.",...v.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't report this message as spam",
    detail: "This account has no Junk folder. Create one named Junk or Spam in your mail provider, then report this message again.",
    reportHref: REPORT_URL
  })
}`,...w.parameters?.docs?.source},description:{story:`Report spam failing because the account has nowhere to file it. The reason
names the folder and the fix, so this one is actionable without the report
link — which is offered anyway, because the user should not have to decide.`,...w.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't report this message as spam",
    detail: "The mail server did not answer.",
    reportHref: REPORT_URL
  })
}`,...b.parameters?.docs?.source},description:{story:`Report spam failing on a message under the spam warning banner, which stays
in place.`,...b.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "error",
    title: "Couldn't check this message again",
    detail: "Quarterly report: a move is still settling. Remit will retry it once the move lands.",
    reportHref: REPORT_URL,
    onRetry: () => undefined
  })
}`,...R.parameters?.docs?.source},description:{story:`A Check again on one message that failed with a retryable code. The banner
still says what failed; Try again re-runs the check and dismisses it.`,...R.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Draft saved locally",
    detail: "The server did not answer, so this draft has not been uploaded."
  })
}`,...T.parameters?.docs?.source},description:{story:"Something degraded rather than broke.",...T.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source},description:{story:`The spellchecker stopping (#707): the writer cannot fix this one, so the
banner says what stopped, what is happening instead, and offers the report
already filled in.`,...h.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Couldn't delete this message yet",
    detail: "It is still being moved on the mail server. Try again in a moment."
  })
}`,...k.parameters?.docs?.source},description:{story:`A delete refused because the message is still being moved on the mail server
(#845). Transient: the same press works once the move confirms, so the copy
says so rather than sending the user off to report a bug.`,...k.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: banner({
    severity: "warning",
    title: "Couldn't delete 4 messages yet",
    detail: "An earlier move never finished, so where this message sits is unknown. Sync the folder, then delete it again."
  })
}`,...x.parameters?.docs?.source},description:{story:`The same refusal after the move gave up without confirming. Waiting will
never clear this one, so the remedy is a resync instead.`,...x.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "With Action Link (dark)",
  parameters: {
    theme: "dark"
  },
  args: WithActionLink.args
}`,...B.parameters?.docs?.source},description:{story:"The action link on the dark theme.",...B.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source},description:{story:"Banners never stack. The error shows before the newer warning.",...g.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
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
}`,...N.parameters?.docs?.source}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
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
}`,...S.parameters?.docs?.source},description:{story:"On a phone the cross and Try again are 44px, and one line keeps the cross inside.",...S.parameters?.docs?.description}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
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
}`,..._.parameters?.docs?.source}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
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
}`,...C.parameters?.docs?.source},description:{story:"A reason that names many emails scrolls, and the way out stays on the screen.",...C.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:'panel("page")',...E.parameters?.docs?.source},description:{story:"A panel that fills the phone holds the notice right above its buttons.",...E.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:'panel("sheet")',...P.parameters?.docs?.source},description:{story:"Over the dimmed page, right above the sheet.",...P.parameters?.docs?.description}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  ...panel("sheet", 30),
  play: async () => {
    const notice = await screen.findByRole("region", {
      name: "Notifications"
    });
    // Heights, because the sheet is still on its way up.
    await expect(notice.offsetHeight + screen.getByRole("dialog").offsetHeight).toBeLessThanOrEqual(window.innerHeight);
  }
}`,...L.parameters?.docs?.source},description:{story:"A sheet that would fill the screen leaves room for the whole notice.",...L.parameters?.docs?.description}}};const st=["Failed","NoDetail","NoJunkFolder","ReportSpamFailed","CheckAgainRetryable","Warning","WithActionLink","PlacementInFlight","PlacementUnverified","WithActionLinkDark","Several","DismissShowsTheNext","OnThePhone","OneLineOnThePhone","LongReason","InAPanelOnThePhone","AboveASheetOnThePhone","AboveATallSheetOnThePhone"];export{P as AboveASheetOnThePhone,L as AboveATallSheetOnThePhone,R as CheckAgainRetryable,N as DismissShowsTheNext,y as Failed,E as InAPanelOnThePhone,C as LongReason,v as NoDetail,w as NoJunkFolder,S as OnThePhone,_ as OneLineOnThePhone,k as PlacementInFlight,x as PlacementUnverified,b as ReportSpamFailed,g as Several,T as Warning,h as WithActionLink,B as WithActionLinkDark,st as __namedExportsOrder,rt as default};
