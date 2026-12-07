import{j as p}from"./iframe-DcQUd8TX.js";import{N as h}from"./nav-sidebar-Bd5SlFR4.js";import{a as v}from"./fixtures-BASeBzf-.js";import"./preload-helper-PPVm8Dsz.js";import"./mails-BngzTP1v.js";import"./createLucideIcon-cebxmw7o.js";import"./bell-off-DoWmuMEO.js";import"./calendar-days-BvElqgM_.js";import"./chevron-down-f5ORy7GY.js";import"./chevron-right-DWX2szMI.js";import"./circle-alert-CGF2Gdx6.js";import"./account-service-status-D3blwehK.js";import"./cn-IyxL_b2c.js";import"./badge-CR_UsMk8.js";import"./banner-CoytLFwF.js";import"./x-BQ0EIaQU.js";import"./button-BBLZgXZ0.js";import"./file-text-COXiiiRf.js";import"./folder-DpA49CCS.js";import"./inbox-DL4_G7mX.js";import"./lock-Cw-iTtMN.js";import"./octagon-alert-zMGBmHaI.js";import"./send-CdgSwpqV.js";import"./sparkles-6BVoC7Xf.js";import"./star-DImUQykP.js";import"./trash-zoajb397.js";import"./folder-tree-lS__Eg2V.js";import"./label-color-CbbIIEbk.js";import"./roving-focus-CkWdRqxJ.js";const{expect:t,userEvent:b,within:d}=__STORYBOOK_MODULE_TEST__,K={title:"Mail/Sidebar",component:h,parameters:{layout:"fullscreen"},args:{accounts:v,briefUnseen:7,onSelectNav:()=>{}},render:n=>p.jsx("div",{className:"h-screen w-64 border-r border-line",children:p.jsx(h,{...n})})},a={args:{selectedNavId:"personal-inbox"}},r={args:{selectedNavId:"personal-inbox",variant:"drawer"},play:async({canvasElement:n})=>{const e=d(n),m=[e.getByRole("button",{name:/daily brief/i}),e.getAllByRole("button",{name:/personal/i})[0],e.getAllByRole("button",{name:/folders/i})[0]];for(const u of m)await t(u.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)}},o={args:{selectedNavId:"label:priority",labels:[{id:"label:priority",name:"Priority",color:"Red"},{id:"label:promoties",name:"Promoties",color:"Orange"},{id:"label:notifications",name:"Notifications",color:"Default"}]},play:async({canvasElement:n})=>{const m=d(n).getAllByRole("button").map(u=>u.textContent);await t(m.slice(0,4)).toEqual(["Daily brief7","Priority","Promoties","Notifications"])}},l={id:"acct-hostnet",label:"Hostnet",email:"hostnet-user@example.com",hierarchyDelimiter:"/",mailboxes:[{id:"hn-inbox",name:"Inbox",role:"inbox",fullPath:"INBOX",unseen:8},{id:"hn-drafts",name:"Drafts",role:"drafts",fullPath:"INBOX/Drafts"},{id:"hn-sent",name:"Sent",role:"sent",fullPath:"INBOX/Sent"},{id:"hn-archive",name:"Archive",role:"archive",fullPath:"INBOX/Archive"},{id:"hn-spam",name:"Spam",role:"junk",fullPath:"INBOX/Spam",unseen:3},{id:"hn-trash",name:"Trash",role:"trash",fullPath:"INBOX/Deleted Messages"},{id:"hn-news",name:"Nieuwsbrieven",fullPath:"INBOX/Nieuwsbrieven",unseen:2}]},s={args:{accounts:[{...l,mailboxes:[...l.mailboxes,{id:"hn-shared",name:"Team",fullPath:"Shared/Team",note:{kind:"unavailable",text:"The mail server refuses to open this folder. Check its permissions on the server, or unsubscribe from it."}}]}],selectedNavId:"hn-inbox"}},i={args:{accounts:[{...l,mailboxes:[...l.mailboxes,{id:"hn-news-tech",name:"Tech",fullPath:"INBOX/Nieuwsbrieven/Tech",unseen:5},{id:"hn-news-tech-rust",name:"Rust",fullPath:"INBOX/Nieuwsbrieven/Tech/Rust"},{id:"hn-receipts",name:"Receipts",fullPath:"INBOX/Receipts"}]}],selectedNavId:"hn-receipts"},play:async({canvasElement:n})=>{const e=d(n);await t(e.getByText("Rust")).toBeInTheDocument(),await b.click(e.getByRole("button",{name:"Collapse Nieuwsbrieven"})),await t(e.queryByText("Tech")).not.toBeInTheDocument(),await t(e.queryByText("Rust")).not.toBeInTheDocument(),await b.click(e.getByRole("button",{name:"Expand Nieuwsbrieven"})),await t(e.getByText("Rust")).toBeInTheDocument()}},c={args:{accounts:[{id:"acct-personal",label:"Personal",email:"reader@example.com",hierarchyDelimiter:"/",status:"error",onRetry:()=>{},mailboxes:[]}],selectedNavId:"brief"}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "personal-inbox"
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
    selectedNavId: "brief"
  }
}`,...c.parameters?.docs?.source}}};const Y=["Default","Drawer","WithLabels","UnavailableSharedFolder","NestedFolders","LoadError"];export{a as Default,r as Drawer,c as LoadError,i as NestedFolders,s as UnavailableSharedFolder,o as WithLabels,Y as __namedExportsOrder,K as default};
