import{j as r}from"./iframe-CupnK-LR.js";import{B as h}from"./bug-DVBwx0nx.js";import{L as w}from"./log-out-BnmdHGXd.js";import{D as d}from"./drawer-row-iEJsBesW.js";import{P as S}from"./phone-drawer-ezK8jxYu.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./cn-9uPUWyqs.js";import"./bell-off-HI6NVE6b.js";import"./chevron-down-O21KVgeM.js";import"./chevron-right-oASp2gMu.js";import"./clock-dlK01FE0.js";import"./folder-C2xCYi2l.js";import"./inbox-3JSwJdT_.js";import"./star-oWyN1JBF.js";import"./label-color-BDJ-ZUeE.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./nav-sidebar-BLbFeJUD.js";import"./archive-D-ophUrp.js";import"./circle-pause-272EKFbf.js";import"./file-text-CH2L6TZi.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./trash-PLN4anYc.js";import"./folder-tree-lS__Eg2V.js";import"./roving-focus-BSMPKgQD.js";import"./account-service-choice-BSrmX6Jm.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useControlled-B6t5pF-q.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./app-shell-CvjpP2gG.js";import"./calendar-days-DYYRIxZZ.js";import"./mail-DfVncj5I.js";import"./notice-place-CvJ6_FIs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./pane-CLwQT48q.js";import"./tooltip-BgcUNpFB.js";import"./useTimeout-CWJpFayL.js";import"./safePolygon-DR6j7AzV.js";import"./FloatingRootStore-DIWVuHBm.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./store-BXstjXp3.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./panel-left-open-FJiPmSI6.js";const{expect:u,fn:x,userEvent:b,within:y}=__STORYBOOK_MODULE_TEST__,o=(e,t,a={})=>({id:`${e}/${t}`,name:t.split("/").at(-1)??t,fullPath:t,...a}),g=(e,t,a)=>({id:e,label:t,email:`robin@${e}.example`,hierarchyDelimiter:"/",outboxPending:0,mailboxes:[o(e,"Inbox",{role:"inbox",unseen:9}),o(e,"Drafts",{role:"drafts"}),o(e,"Sent",{role:"sent"}),o(e,"Archive",{role:"archive"}),o(e,"Spam",{role:"junk",unseen:3}),o(e,"Trash",{role:"trash"}),...a]}),i=[g("personal","Personal",[o("personal","Family"),o("personal","Family/School",{unseen:2}),o("personal","Newsletters",{unseen:38})]),g("studio","Studio",[o("studio","Clients",{unseen:1}),o("studio","Clients/Harbour museum")])],v=[{id:"label:todo",name:"To do",color:"Red",unseen:3},{id:"label:bills",name:"Bills",color:"Yellow",unseen:2},{id:"label:orders",name:"Orders",color:"Teal"},{id:"label:later",name:"Read later",color:"Purple",unseen:12}],He={title:"Design System/Mail/PhoneDrawer",component:S,args:{accounts:i,labels:v,selectedNavId:"inbox",inboxUnseen:13,onSelectNav:x(),footer:r.jsxs(r.Fragment,{children:[r.jsx(d,{icon:r.jsx(h,{}),label:"Report a bug"}),r.jsx(d,{icon:r.jsx(w,{}),label:"Sign out"})]})},globals:{viewport:{value:"mobile",isRotated:!1}},decorators:[e=>r.jsx("div",{className:"bg-card px-3",children:r.jsx(e,{})})]},s={args:{defaultAccountId:"studio"},play:async({args:e,canvasElement:t})=>{const a=y(t),l=f=>a.getByRole("button",{name:f}).getAttribute("aria-expanded");await u([l("Personal"),l("Studio")]).toEqual(["false","true"]),await b.click(a.getByRole("button",{name:"Personal"})),await u([l("Personal"),l("Studio")]).toEqual(["true","false"]),await b.click(a.getByRole("button",{name:"School, 2 unread"})),await u(e.onSelectNav).toHaveBeenCalledWith("personal/Family/School")}},m={args:{selectedNavId:"studio/Clients/Harbour museum"}},n={args:{defaultAccountId:"studio",accounts:[{...i[0],muted:!0},{...i[1],mailboxes:[o("studio","Inbox",{role:"inbox",note:{kind:"failure",text:"Couldn't mark as read"}}),o("studio","Team",{note:{kind:"unavailable",text:"The mail server refuses to open this folder."}})]}]}},c={args:{accounts:i.map(e=>({...e,status:"loading",mailboxes:[]}))}},p={args:{accounts:i.map(e=>({...e,status:"error",mailboxes:[],onRetry:x()}))}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    defaultAccountId: "studio"
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const drawer = within(canvasElement);
    const open = (name: string) => drawer.getByRole("button", {
      name
    }).getAttribute("aria-expanded");
    await expect([open("Personal"), open("Studio")]).toEqual(["false", "true"]);
    await userEvent.click(drawer.getByRole("button", {
      name: "Personal"
    }));
    await expect([open("Personal"), open("Studio")]).toEqual(["true", "false"]);
    await userEvent.click(drawer.getByRole("button", {
      name: "School, 2 unread"
    }));
    await expect(args.onSelectNav).toHaveBeenCalledWith("personal/Family/School");
  }
}`,...s.parameters?.docs?.source},description:{story:"One account is open. Opening the other closes it and puts it last.",...s.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "studio/Clients/Harbour museum"
  }
}`,...m.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    defaultAccountId: "studio",
    accounts: [{
      ...accounts[0],
      muted: true
    }, {
      ...accounts[1],
      mailboxes: [folder("studio", "Inbox", {
        role: "inbox",
        note: {
          kind: "failure",
          text: "Couldn't mark as read"
        }
      }), folder("studio", "Team", {
        note: {
          kind: "unavailable",
          text: "The mail server refuses to open this folder."
        }
      })]
    }]
  }
}`,...n.parameters?.docs?.source},description:{story:"A folder that can't be opened says why, and a muted account says it is muted.",...n.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: accounts.map(each => ({
      ...each,
      status: "loading",
      mailboxes: []
    }))
  }
}`,...c.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: accounts.map(each => ({
      ...each,
      status: "error",
      mailboxes: [],
      onRetry: fn()
    }))
  }
}`,...p.parameters?.docs?.source}}};const qe=["Default","InAFolder","Trouble","Loading","LoadError"];export{s as Default,m as InAFolder,p as LoadError,c as Loading,n as Trouble,qe as __namedExportsOrder,He as default};
