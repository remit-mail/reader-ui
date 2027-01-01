import{j as u}from"./iframe-AD56Mv96.js";import{N as p}from"./nav-sidebar-BbMHFcs2.js";import{a as v}from"./fixtures-eA4QVNF1.js";import"./preload-helper-PPVm8Dsz.js";import"./mails-DE7AuC0k.js";import"./createLucideIcon-B59oU-0Y.js";import"./chevron-down-TJalW0cz.js";import"./chevron-right-C23SHoMI.js";import"./circle-alert-Bo5rHl5H.js";import"./folder-7_EDrP_h.js";import"./inbox-Dx3gu1YJ.js";import"./octagon-alert-CcKu3kfA.js";import"./send-tixTdqed.js";import"./star-DnftViL-.js";import"./trash-CRfAZrR2.js";import"./cn-9uPUWyqs.js";import"./folder-tree-Y07aGoe0.js";import"./label-color-F84bjOiV.js";import"./roving-focus-C9fEvBYw.js";import"./account-service-choice-CC0WXgY-.js";import"./failure-alert-B9we_8_c.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./checkbox-CtU57VTe.js";import"./check-DNgOmhZJ.js";import"./FloatingRootStore-DovCMPBO.js";import"./createBaseUIEventDetails-C-djqUfd.js";import"./visuallyHidden-BI2aS7uD.js";import"./useTimeout-yBjmUrok.js";import"./index-BhfCnihb.js";import"./with-selector-CU324WWs.js";import"./useLabelableId-CWQraR-Z.js";import"./useValueChanged-DtAD1_3y.js";import"./field-Dtgfc3eO.js";import"./label-DCMQuIp2.js";import"./mail-Dv89gNPB.js";import"./notice-place-Bq3TARh6.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";import"./pane-DQf28WVc.js";import"./store-YZjvI25G.js";import"./safePolygon-XiDmGx_P.js";import"./usePositioner-CPTzMfe3.js";const{expect:t,userEvent:d,within:m}=__STORYBOOK_MODULE_TEST__,le={title:"Mail/Sidebar",component:p,parameters:{layout:"fullscreen"},args:{accounts:v,inboxUnseen:7,outboxToCheck:2,onSelectNav:()=>{}},render:n=>u.jsx("div",{className:"h-screen w-64 border-r border-border",children:u.jsx(p,{...n})})},o={args:{selectedNavId:"personal-inbox"}},r={args:{selectedNavId:"label:priority",labels:[{id:"label:priority",name:"Priority",color:"Red"},{id:"label:promoties",name:"Promoties",color:"Orange"},{id:"label:notifications",name:"Notifications",color:"Default"}]},play:async({canvasElement:n})=>{const h=m(n).getAllByRole("button").map(b=>b.textContent);await t(h.slice(0,4)).toEqual(["Unified inbox7","Priority","Promoties","Notifications"])}},l={id:"acct-hostnet",label:"Hostnet",email:"hostnet-user@example.com",hierarchyDelimiter:"/",mailboxes:[{id:"hn-inbox",name:"Inbox",role:"inbox",fullPath:"INBOX",unseen:8},{id:"hn-drafts",name:"Drafts",role:"drafts",fullPath:"INBOX/Drafts"},{id:"hn-sent",name:"Sent",role:"sent",fullPath:"INBOX/Sent"},{id:"hn-archive",name:"Archive",role:"archive",fullPath:"INBOX/Archive"},{id:"hn-spam",name:"Spam",role:"junk",fullPath:"INBOX/Spam",unseen:3},{id:"hn-trash",name:"Trash",role:"trash",fullPath:"INBOX/Deleted Messages"},{id:"hn-news",name:"Nieuwsbrieven",fullPath:"INBOX/Nieuwsbrieven",unseen:2}]},s={args:{accounts:[{...l,mailboxes:[...l.mailboxes,{id:"hn-shared",name:"Team",fullPath:"Shared/Team",note:{kind:"unavailable",text:"The mail server refuses to open this folder. Check its permissions on the server, or unsubscribe from it."}}]}],selectedNavId:"hn-inbox"}},i={args:{accounts:[{...l,mailboxes:[...l.mailboxes,{id:"hn-news-tech",name:"Tech",fullPath:"INBOX/Nieuwsbrieven/Tech",unseen:5},{id:"hn-news-tech-rust",name:"Rust",fullPath:"INBOX/Nieuwsbrieven/Tech/Rust"},{id:"hn-receipts",name:"Receipts",fullPath:"INBOX/Receipts"}]}],selectedNavId:"hn-receipts"},play:async({canvasElement:n})=>{const e=m(n);await t(e.getByText("Rust")).toBeInTheDocument(),await d.click(e.getByRole("button",{name:"Collapse Nieuwsbrieven"})),await t(e.queryByText("Tech")).not.toBeInTheDocument(),await t(e.queryByText("Rust")).not.toBeInTheDocument(),await d.click(e.getByRole("button",{name:"Expand Nieuwsbrieven"})),await t(e.getByText("Rust")).toBeInTheDocument()}},c={args:{accounts:[{id:"acct-personal",label:"Personal",email:"reader@example.com",hierarchyDelimiter:"/",status:"error",onRetry:()=>{},mailboxes:[]}],selectedNavId:"inbox"}},a={args:{selectedNavId:"inbox",accounts:[],offline:!0},play:async({canvasElement:n})=>{const e=m(n);await t(e.getByText("No connection")).toBeVisible(),await t(e.queryByText("No mail accounts configured")).toBeNull()}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox"
  }
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...s.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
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
}`,...c.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "inbox",
    accounts: [],
    offline: true
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No connection")).toBeVisible();
    await expect(canvas.queryByText("No mail accounts configured")).toBeNull();
  }
}`,...a.parameters?.docs?.source},description:{story:"Opened without a connection, so nobody knows which accounts there are.",...a.parameters?.docs?.description}}};const me=["Default","WithLabels","UnavailableSharedFolder","NestedFolders","LoadError","Offline"];export{o as Default,c as LoadError,i as NestedFolders,a as Offline,s as UnavailableSharedFolder,r as WithLabels,me as __namedExportsOrder,le as default};
