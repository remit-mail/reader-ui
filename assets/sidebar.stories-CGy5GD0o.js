import{j as m}from"./iframe-CupnK-LR.js";import{N as l}from"./nav-sidebar-BLbFeJUD.js";import{a as b}from"./fixtures-BASeBzf-.js";import"./preload-helper-PPVm8Dsz.js";import"./archive-D-ophUrp.js";import"./createLucideIcon-DFQQEYhr.js";import"./bell-off-HI6NVE6b.js";import"./chevron-down-O21KVgeM.js";import"./chevron-right-oASp2gMu.js";import"./circle-alert-CZCU8PJ6.js";import"./circle-pause-272EKFbf.js";import"./file-text-CH2L6TZi.js";import"./folder-C2xCYi2l.js";import"./inbox-3JSwJdT_.js";import"./mails-Dax8ydRD.js";import"./octagon-alert-C2oE7ED4.js";import"./send-DRfk1elR.js";import"./star-oWyN1JBF.js";import"./trash-PLN4anYc.js";import"./cn-9uPUWyqs.js";import"./folder-tree-lS__Eg2V.js";import"./label-color-BDJ-ZUeE.js";import"./roving-focus-BSMPKgQD.js";import"./account-service-choice-BSrmX6Jm.js";import"./failure-alert-Dteuzayf.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./checkbox-OubiifJH.js";import"./minus-DX3fGSLu.js";import"./check-DbeHJhw9.js";import"./useControlled-B6t5pF-q.js";import"./visuallyHidden-BsIGJQ4u.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./reason-parts-FpouY41m.js";import"./useValueChanged-CsFUmF2L.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useOnMount-DoZn18M5.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./app-shell-CvjpP2gG.js";import"./calendar-days-DYYRIxZZ.js";import"./mail-DfVncj5I.js";import"./notice-place-CvJ6_FIs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./pane-CLwQT48q.js";import"./tooltip-BgcUNpFB.js";import"./useTimeout-CWJpFayL.js";import"./safePolygon-DR6j7AzV.js";import"./FloatingRootStore-DIWVuHBm.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./store-BXstjXp3.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./usePositioner-JS2Owmnx.js";import"./DirectionContext-ABOZY7Yp.js";import"./panel-left-open-FJiPmSI6.js";const{expect:n,userEvent:p,within:u}=__STORYBOOK_MODULE_TEST__,Oe={title:"Mail/Sidebar",component:l,parameters:{layout:"fullscreen"},args:{accounts:b,inboxUnseen:7,onSelectNav:()=>{}},render:t=>m.jsx("div",{className:"h-screen w-64 border-r border-border",children:m.jsx(l,{...t})})},a={args:{selectedNavId:"personal-inbox"}},o={args:{selectedNavId:"label:priority",labels:[{id:"label:priority",name:"Priority",color:"Red"},{id:"label:promoties",name:"Promoties",color:"Orange"},{id:"label:notifications",name:"Notifications",color:"Default"}]},play:async({canvasElement:t})=>{const d=u(t).getAllByRole("button").map(h=>h.textContent);await n(d.slice(0,4)).toEqual(["Unified inbox7","Priority","Promoties","Notifications"])}},c={id:"acct-hostnet",label:"Hostnet",email:"hostnet-user@example.com",hierarchyDelimiter:"/",mailboxes:[{id:"hn-inbox",name:"Inbox",role:"inbox",fullPath:"INBOX",unseen:8},{id:"hn-drafts",name:"Drafts",role:"drafts",fullPath:"INBOX/Drafts"},{id:"hn-sent",name:"Sent",role:"sent",fullPath:"INBOX/Sent"},{id:"hn-archive",name:"Archive",role:"archive",fullPath:"INBOX/Archive"},{id:"hn-spam",name:"Spam",role:"junk",fullPath:"INBOX/Spam",unseen:3},{id:"hn-trash",name:"Trash",role:"trash",fullPath:"INBOX/Deleted Messages"},{id:"hn-news",name:"Nieuwsbrieven",fullPath:"INBOX/Nieuwsbrieven",unseen:2}]},r={args:{accounts:[{...c,mailboxes:[...c.mailboxes,{id:"hn-shared",name:"Team",fullPath:"Shared/Team",note:{kind:"unavailable",text:"The mail server refuses to open this folder. Check its permissions on the server, or unsubscribe from it."}}]}],selectedNavId:"hn-inbox"}},i={args:{accounts:[{...c,mailboxes:[...c.mailboxes,{id:"hn-news-tech",name:"Tech",fullPath:"INBOX/Nieuwsbrieven/Tech",unseen:5},{id:"hn-news-tech-rust",name:"Rust",fullPath:"INBOX/Nieuwsbrieven/Tech/Rust"},{id:"hn-receipts",name:"Receipts",fullPath:"INBOX/Receipts"}]}],selectedNavId:"hn-receipts"},play:async({canvasElement:t})=>{const e=u(t);await n(e.getByText("Rust")).toBeInTheDocument(),await p.click(e.getByRole("button",{name:"Collapse Nieuwsbrieven"})),await n(e.queryByText("Tech")).not.toBeInTheDocument(),await n(e.queryByText("Rust")).not.toBeInTheDocument(),await p.click(e.getByRole("button",{name:"Expand Nieuwsbrieven"})),await n(e.getByText("Rust")).toBeInTheDocument()}},s={args:{accounts:[{id:"acct-personal",label:"Personal",email:"reader@example.com",hierarchyDelimiter:"/",status:"error",onRetry:()=>{},mailboxes:[]}],selectedNavId:"inbox"}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox"
  }
}`,...a.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "label:priority",
    labels: [{
      id: "label:priority",
      name: "Priority",
      color: "Red"
    }, {
      id: "label:promoties",
      name: "Promoties",
      color: "Orange"
    }, {
      id: "label:notifications",
      name: "Notifications",
      color: "Default"
    }]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const entries = canvas.getAllByRole("button").map(button => button.textContent);
    await expect(entries.slice(0, 4)).toEqual(["Unified inbox7", "Priority", "Promoties", "Notifications"]);
  }
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [{
      ...hostnetAccount,
      mailboxes: [...hostnetAccount.mailboxes, {
        id: "hn-shared",
        name: "Team",
        fullPath: "Shared/Team",
        note: {
          kind: "unavailable",
          text: "The mail server refuses to open this folder. Check its permissions on the server, or unsubscribe from it."
        }
      }]
    }],
    selectedNavId: "hn-inbox"
  }
}`,...r.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [{
      ...hostnetAccount,
      mailboxes: [...hostnetAccount.mailboxes, {
        id: "hn-news-tech",
        name: "Tech",
        fullPath: "INBOX/Nieuwsbrieven/Tech",
        unseen: 5
      }, {
        id: "hn-news-tech-rust",
        name: "Rust",
        fullPath: "INBOX/Nieuwsbrieven/Tech/Rust"
      }, {
        id: "hn-receipts",
        name: "Receipts",
        fullPath: "INBOX/Receipts"
      }]
    }],
    selectedNavId: "hn-receipts"
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Rust")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", {
      name: "Collapse Nieuwsbrieven"
    }));
    await expect(canvas.queryByText("Tech")).not.toBeInTheDocument();
    await expect(canvas.queryByText("Rust")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", {
      name: "Expand Nieuwsbrieven"
    }));
    await expect(canvas.getByText("Rust")).toBeInTheDocument();
  }
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [{
      id: "acct-personal",
      label: "Personal",
      email: "reader@example.com",
      hierarchyDelimiter: "/",
      status: "error",
      onRetry: () => undefined,
      mailboxes: []
    }],
    selectedNavId: "inbox"
  }
}`,...s.parameters?.docs?.source}}};const De=["Default","WithLabels","UnavailableSharedFolder","NestedFolders","LoadError"];export{a as Default,s as LoadError,i as NestedFolders,r as UnavailableSharedFolder,o as WithLabels,De as __namedExportsOrder,Oe as default};
