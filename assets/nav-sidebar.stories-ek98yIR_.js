import{j as w}from"./iframe-ClOepYeZ.js";import{N as T}from"./nav-sidebar-LkolKh3Q.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-IyxL_b2c.js";import"./folder-tree-lS__Eg2V.js";import"./label-color-CbbIIEbk.js";import"./roving-focus-TmFDHTkA.js";import"./account-service-status-B5gJ8vSj.js";import"./badge-BSnxnnKQ.js";import"./banner-dafb40Y6.js";import"./button-ABMDeNsj.js";import"./x-_R9tB-zD.js";import"./createLucideIcon-B-JOS_DK.js";import"./sparkles-BEXbZT4P.js";import"./calendar-days-D4aXW_Xa.js";import"./star-CT5ncd3P.js";import"./chevron-down-D1JNC241.js";import"./chevron-right-BDauqlW0.js";import"./bell-off-DsyISsZc.js";import"./circle-alert-D2MY_iQx.js";import"./send-re6PqgfQ.js";import"./folder-DzI9UXwt.js";import"./lock-CJvf3dk_.js";import"./trash-Dem8_cPJ.js";import"./octagon-alert-BcluQ7Le.js";import"./mails-BaH7Org2.js";import"./file-text-CdOEcRh4.js";import"./inbox-w5YyUboX.js";const{expect:r,userEvent:P,within:B}=__STORYBOOK_MODULE_TEST__,S=[{id:"acct-personal",label:"Personal",email:"reader@example.com",hierarchyDelimiter:"/",outboxPending:2,mailboxes:[{id:"personal-inbox",name:"Inbox",role:"inbox",unseen:12},{id:"personal-sent",name:"Sent",role:"sent"},{id:"personal-archive",name:"Archive",role:"archive"},{id:"personal-trash",name:"Trash",role:"trash"},{id:"personal-receipts",name:"Receipts",unseen:3},{id:"personal-travel",name:"Travel"}]},{id:"acct-work",label:"Work",email:"reader@work.example",hierarchyDelimiter:"/",outboxPending:0,mailboxes:[{id:"work-inbox",name:"Inbox",role:"inbox",unseen:4},{id:"work-sent",name:"Sent",role:"sent"},{id:"work-trash",name:"Trash",role:"trash"}]}],D={id:"acct-archivist",label:"Archivist",email:"archivist@example.com",hierarchyDelimiter:"/",mailboxes:[{id:"arch-inbox",name:"Inbox",role:"inbox",unseen:1},{id:"arch-sent",name:"Sent",role:"sent"},{id:"arch-trash",name:"Trash",role:"trash"},{id:"arch-clients",name:"Clients"},{id:"arch-invoices",name:"Invoices"},{id:"arch-projects",name:"Projects"},{id:"arch-newsletters",name:"Newsletters"},{id:"arch-receipts",name:"Receipts"},{id:"arch-travel",name:"Travel"},{id:"arch-legal",name:"Legal"},{id:"arch-taxes",name:"Taxes"},{id:"arch-misc",name:"Misc"},{id:"arch-2019",name:"2019"},{id:"arch-2020",name:"2020"}]},se={title:"Playground/Shipped/Mail/NavSidebar",component:T,parameters:{layout:"fullscreen"},args:{accounts:S,briefUnseen:7,onSelectNav:()=>{}},render:a=>w.jsx("div",{className:"h-screen w-64 border-r border-line",children:w.jsx(T,{...a})})},i={args:{selectedNavId:"personal-inbox"}},c={args:{selectedNavId:"personal-inbox",variant:"drawer"},play:async({canvasElement:a})=>{const e=B(a),s=[e.getByRole("button",{name:/daily brief/i}),e.getAllByRole("button",{name:/personal/i})[0],e.getAllByRole("button",{name:/folders/i})[0]];for(const t of s)await r(t.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)}},l={args:{selectedNavId:"brief"}},d={args:{selectedNavId:"flagged"}},m={args:{selectedNavId:"settings"}},u={args:{selectedNavId:"label:priority",labels:[{id:"label:priority",name:"Priority",color:"Red"},{id:"label:promoties",name:"Promoties",color:"Orange"},{id:"label:notifications",name:"Notifications",color:"Default"}]},play:async({canvasElement:a})=>{const s=B(a).getAllByRole("button").map(t=>t.textContent);await r(s.slice(0,4)).toEqual(["Daily brief7","Priority","Promoties","Notifications"])}},p={args:{selectedNavId:"personal-inbox",labels:[{id:"label:priority",name:"Priority",color:"Red",unseen:4},{id:"label:promoties",name:"Promoties",color:"Orange",unseen:27},{id:"label:notifications",name:"Notifications",color:"Default"}]}},h={args:{accounts:[D],selectedNavId:"arch-inbox"}},n={id:"acct-hostnet",label:"Hostnet",email:"hostnet-user@example.com",hierarchyDelimiter:"/",mailboxes:[{id:"hn-inbox",name:"Inbox",role:"inbox",fullPath:"INBOX",unseen:8},{id:"hn-drafts",name:"Drafts",role:"drafts",fullPath:"INBOX/Drafts"},{id:"hn-sent",name:"Sent",role:"sent",fullPath:"INBOX/Sent"},{id:"hn-archive",name:"Archive",role:"archive",fullPath:"INBOX/Archive"},{id:"hn-spam",name:"Spam",role:"junk",fullPath:"INBOX/Spam",unseen:3},{id:"hn-trash",name:"Trash",role:"trash",fullPath:"INBOX/Deleted Messages"},{id:"hn-news",name:"Nieuwsbrieven",fullPath:"INBOX/Nieuwsbrieven",unseen:2}]},b={args:{accounts:[{...n,mailboxes:[...n.mailboxes,{id:"hn-locked",name:"Locked",fullPath:"INBOX/Locked",note:{kind:"failure",text:"The mail server refused the last change: Permission denied"}}]}],selectedNavId:"hn-inbox"}},v={args:{accounts:[{...n,mailboxes:[...n.mailboxes,{id:"hn-shared",name:"Team",fullPath:"Shared/Team",note:{kind:"unavailable",text:"The mail server refuses to open this folder. Check its permissions on the server, or unsubscribe from it."}}]}],selectedNavId:"hn-inbox"}},g={args:{accounts:[n],selectedNavId:"hn-inbox"}},x={args:{accounts:[{...n,mailboxes:[...n.mailboxes,{id:"hn-news-tech",name:"Tech",fullPath:"INBOX/Nieuwsbrieven/Tech",unseen:5},{id:"hn-news-tech-rust",name:"Rust",fullPath:"INBOX/Nieuwsbrieven/Tech/Rust"},{id:"hn-receipts",name:"Receipts",fullPath:"INBOX/Receipts"}]}],selectedNavId:"hn-receipts"},play:async({canvasElement:a})=>{const e=B(a);await r(e.getByText("Rust")).toBeInTheDocument(),await P.click(e.getByRole("button",{name:"Collapse Nieuwsbrieven"})),await r(e.queryByText("Tech")).not.toBeInTheDocument(),await r(e.queryByText("Rust")).not.toBeInTheDocument(),await P.click(e.getByRole("button",{name:"Expand Nieuwsbrieven"})),await r(e.getByText("Rust")).toBeInTheDocument()}},f={args:{selectedNavId:"outbox"}},N={args:{accounts:[],selectedNavId:"brief"}},y={args:{accounts:[{id:"acct-personal",label:"Personal",email:"reader@example.com",hierarchyDelimiter:"/",status:"loading",mailboxes:[]}],selectedNavId:"brief"}},I={args:{accounts:[{id:"acct-personal",label:"Personal",email:"reader@example.com",hierarchyDelimiter:"/",status:"error",onRetry:()=>{},mailboxes:[]}],selectedNavId:"brief"}},o={args:{selectedNavId:"personal-inbox",linkComponent:({navId:a,className:e,ariaLabel:s,title:t,children:R})=>w.jsx("a",{href:`#/${a}`,className:e,"aria-label":s,title:t,children:R})}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox"
  }
}`,...i.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox",
    variant: "drawer"
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const rows = [canvas.getByRole("button", {
      name: /daily brief/i
    }), canvas.getAllByRole("button", {
      name: /personal/i
    })[0], canvas.getAllByRole("button", {
      name: /folders/i
    })[0]];
    for (const row of rows) {
      await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
  }
}`,...c.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "brief"
  }
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "flagged"
  }
}`,...d.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "settings"
  }
}`,...m.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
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
    await expect(entries.slice(0, 4)).toEqual(["Daily brief7", "Priority", "Promoties", "Notifications"]);
  }
}`,...u.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox",
    labels: [{
      id: "label:priority",
      name: "Priority",
      color: "Red",
      unseen: 4
    }, {
      id: "label:promoties",
      name: "Promoties",
      color: "Orange",
      unseen: 27
    }, {
      id: "label:notifications",
      name: "Notifications",
      color: "Default"
    }]
  }
}`,...p.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [manyFoldersAccount],
    selectedNavId: "arch-inbox"
  }
}`,...h.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [{
      ...hostnetAccount,
      mailboxes: [...hostnetAccount.mailboxes, {
        id: "hn-locked",
        name: "Locked",
        fullPath: "INBOX/Locked",
        note: {
          kind: "failure",
          text: "The mail server refused the last change: Permission denied"
        }
      }]
    }],
    selectedNavId: "hn-inbox"
  }
}`,...b.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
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
}`,...v.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [hostnetAccount],
    selectedNavId: "hn-inbox"
  }
}`,...g.parameters?.docs?.source}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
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
}`,...x.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "outbox"
  }
}`,...f.parameters?.docs?.source}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [],
    selectedNavId: "brief"
  }
}`,...N.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: [{
      id: "acct-personal",
      label: "Personal",
      email: "reader@example.com",
      hierarchyDelimiter: "/",
      status: "loading",
      mailboxes: []
    }],
    selectedNavId: "brief"
  }
}`,...y.parameters?.docs?.source}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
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
    selectedNavId: "brief"
  }
}`,...I.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox",
    linkComponent: ({
      navId,
      className,
      ariaLabel,
      title,
      children
    }) => <a href={\`#/\${navId}\`} className={className} aria-label={ariaLabel} title={title}>
                {children}
            </a>
  }
}`,...o.parameters?.docs?.source},description:{story:"Each nav row is a real anchor: the linkComponent renders <a href>.",...o.parameters?.docs?.description}}};const te=["Default","Drawer","Brief","Flagged","Settings","WithLabels","LabelUnreadCounts","ManyFolders","RefusedFolderChange","UnavailableSharedFolder","Hostnet","NestedFolders","WithOutbox","NoAccounts","Loading","LoadError","AsLinks"];export{o as AsLinks,l as Brief,i as Default,c as Drawer,d as Flagged,g as Hostnet,p as LabelUnreadCounts,I as LoadError,y as Loading,h as ManyFolders,x as NestedFolders,N as NoAccounts,b as RefusedFolderChange,m as Settings,v as UnavailableSharedFolder,u as WithLabels,f as WithOutbox,te as __namedExportsOrder,se as default};
