import{r as F,j as a}from"./iframe-wrmODriB.js";import{D as v,d as H}from"./drawer-row-zvwcLLQM.js";import{c as O}from"./cn-9uPUWyqs.js";import{l as M,i as U}from"./label-color-BDJ-ZUeE.js";import{F as W}from"./failure-alert-CNfo3E6S.js";import{r as $,a as z,w as V,s as Y}from"./nav-sidebar-BXh6snqw.js";import{I as K}from"./inbox-FgrH2rNO.js";import{S as G}from"./star-Da6V-JXp.js";import{C as J}from"./clock-DzhCmjk9.js";import{F as Q}from"./folder-Cvz8xxn1.js";import{B as X}from"./bell-off-DjfaMHtp.js";import{C as Z}from"./chevron-down-i4Ub_Zzh.js";import{C as ee}from"./chevron-right-CpQ_qf9R.js";import{D as ae}from"./download-aT5sbcUN.js";import"./preload-helper-PPVm8Dsz.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./folder-tree-DSOoVelb.js";import"./trash-BOTUFfr_.js";import"./octagon-alert-BtD9B7wH.js";import"./send-l2_KIt0c.js";import"./archive-AistZemy.js";import"./file-text-D1BRCAQg.js";const P=e=>e.role==="inbox";function N({mailbox:e,depth:t,detail:r,selectedNavId:n,onSelectNav:i,linkComponent:b}){const{id:s,name:o,role:d,unseen:u,note:m}=e,x=m?.kind==="failure"?m.text:void 0;return a.jsx(v,{icon:d?$(d):a.jsx(Q,{}),label:o,detail:[r,x].filter(Boolean).join(" · "),count:u,depth:t,current:n===s,unavailable:m?.kind==="unavailable"?m.text:void 0,navId:s,linkComponent:b,onClick:()=>i?.(s)})}function te({account:e,...t}){const{status:r="ready"}=e;if(r==="loading")return a.jsx("p",{className:"px-3 py-3 text-sm text-muted-foreground",children:"Loading folders…"});if(r==="error")return a.jsx(W,{className:"my-2",title:"Couldn't load the folders",onRetry:e.onRetry});const{system:n,nodes:i,treeRows:b}=Y(e),s=new Set(i.map(({path:o})=>o));return a.jsxs(a.Fragment,{children:[n.filter(o=>!P(o)).map(o=>a.jsx(N,{mailbox:o,...t},o.id)),b(s).map(({mailbox:o,depth:d})=>a.jsx(N,{mailbox:o,depth:d,...t},o.id))]})}function D({open:e,onToggle:t,current:r=!1,children:n}){const i=e?Z:ee;return a.jsx("h3",{children:a.jsxs("button",{type:"button","aria-expanded":e,onClick:t,"aria-current":r||void 0,className:O("flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",r?"tint font-medium [--c:var(--fabric-accent)]":"text-muted-foreground active:bg-muted"),children:[a.jsx(i,{className:"size-5 shrink-0","aria-hidden":"true"}),n]})})}function re({account:e,open:t,onToggle:r,...n}){return a.jsxs("section",{"aria-label":e.label,children:[a.jsxs(D,{open:t,onToggle:r,children:[a.jsx("span",{className:"min-w-0 flex-1 truncate",children:e.label}),e.muted&&a.jsxs(a.Fragment,{children:[a.jsx(X,{className:"size-4 shrink-0","aria-hidden":"true"}),a.jsx("span",{className:"shrink-0",children:"muted"})]})]}),t&&a.jsx(te,{account:e,...n})]})}const I="remit.nav.drawer.";function ne({labels:e,selectedNavId:t,onSelectNav:r,linkComponent:n}){const[i,b]=F.useState(()=>z(I,"labels",!1));return a.jsxs("section",{"aria-label":"Labels",children:[a.jsx(D,{open:i,current:!i&&e.some(({id:s})=>s===t),onToggle:()=>{b(!i),V(I,"labels",!i)},children:"Labels"}),i&&a.jsx("div",{className:"flex flex-wrap gap-2 px-3 pb-3",children:e.map(({id:s,name:o,color:d,unseen:u})=>{const m=t===s,x=u!==void 0&&u>0,k=H(m),f=x?`${o}, ${u} unread`:o,R=a.jsxs(a.Fragment,{children:[a.jsx("span",{"aria-hidden":"true",className:O("size-2.5 shrink-0 rounded-full",M[U(d)?d:"Default"])}),a.jsx("span",{className:"truncate",children:o}),x&&a.jsx("span",{className:"text-muted-foreground tabular-nums",children:u})]});return n?a.jsx("span",{className:"contents",children:n({navId:s,className:k,ariaLabel:f,onClick:()=>r?.(s),children:R})},s):a.jsx("button",{type:"button","aria-label":f,"aria-current":m?"page":void 0,onClick:()=>r?.(s),className:k,children:R},s)})})]})}function q({accounts:e,labels:t,selectedNavId:r,inboxUnseen:n,outboxToCheck:i,defaultAccountId:b,onSelectNav:s,linkComponent:o,footer:d}){const u={selectedNavId:r,onSelectNav:s,linkComponent:o},m=e.find(l=>l.mailboxes.some(S=>S.id===r)),[x,k]=F.useState(),f=x?x.id:m?.id??b??e[0]?.id,R=[...e.filter(l=>l.id!==f),...e.filter(l=>l.id===f)];return a.jsxs("nav",{"aria-label":"Folders and labels",children:[a.jsx(v,{icon:a.jsx(K,{}),label:"Unified inbox",count:n,current:r==="inbox",navId:"inbox",linkComponent:o,onClick:()=>s?.("inbox")}),e.flatMap(l=>l.mailboxes.filter(P).map(S=>a.jsx(N,{mailbox:S,detail:l.label,...u},S.id))),a.jsx(v,{icon:a.jsx(G,{}),label:"Starred",current:r==="flagged",navId:"flagged",linkComponent:o,onClick:()=>s?.("flagged")}),a.jsx(v,{icon:a.jsx(J,{}),label:"Outbox",count:i,countWord:"to check",current:r==="outbox",navId:"outbox",linkComponent:o,onClick:()=>s?.("outbox")}),t.length>0&&a.jsx(ne,{labels:t,...u}),R.map(l=>a.jsx(re,{account:l,open:l.id===f,onToggle:()=>k({id:l.id===f?void 0:l.id}),...u},l.id)),d&&a.jsx("div",{className:"pt-6",children:d})]})}q.__docgenInfo={description:`Every mail list a reader can open, as the phone's bottom drawer shows it. What
is opened most comes first: the unified inbox, each account's Inbox, Starred,
the Outbox and one row for the labels. Then come the accounts: one row each, and last the one the
reader is in, open with every folder. Opening another closes it.`,methods:[],displayName:"PhoneDrawer",props:{accounts:{required:!0,tsType:{name:"Array",elements:[{name:"NavAccount"}],raw:"NavAccount[]"},description:""},labels:{required:!0,tsType:{name:"Array",elements:[{name:"NavLabel"}],raw:"NavLabel[]"},description:""},selectedNavId:{required:!0,tsType:{name:"string"},description:`"inbox", "flagged", "outbox", a label's nav id or a mailbox id.`},inboxUnseen:{required:!1,tsType:{name:"number"},description:"Unread in the unified inbox."},outboxToCheck:{required:!1,tsType:{name:"number"},description:"The mails in the Outbox that need a look."},defaultAccountId:{required:!1,tsType:{name:"string"},description:"The account whose folders show while the list spans every account."},onSelectNav:{required:!1,tsType:{name:"signature",type:"function",raw:"(id: string) => void",signature:{arguments:[{type:{name:"string"},name:"id"}],return:{name:"void"}}},description:""},linkComponent:{required:!1,tsType:{name:"signature",type:"function",raw:"(props: NavLinkRenderProps) => ReactElement",signature:{arguments:[{type:{name:"NavLinkRenderProps"},name:"props"}],return:{name:"ReactElement"}}},description:""},footer:{required:!1,tsType:{name:"ReactNode"},description:"What comes last: the offer to install."}}};const{expect:p,fn:_,userEvent:A,within:C}=__STORYBOOK_MODULE_TEST__,c=(e,t,r={})=>({id:`${e}/${t}`,name:t.split("/").at(-1)??t,fullPath:t,...r}),L=(e,t,r)=>({id:e,label:t,email:`robin@${e}.example`,hierarchyDelimiter:"/",mailboxes:[c(e,"Inbox",{role:"inbox",unseen:9}),c(e,"Drafts",{role:"drafts"}),c(e,"Sent",{role:"sent"}),c(e,"Archive",{role:"archive"}),c(e,"Spam",{role:"junk",unseen:3}),c(e,"Trash",{role:"trash"}),...r]}),j=[L("personal","Personal",[c("personal","Family"),c("personal","Family/School",{unseen:2}),c("personal","Newsletters",{unseen:38})]),L("studio","Studio",[c("studio","Clients",{unseen:1}),c("studio","Clients/Harbour museum")])],oe=[{id:"label:todo",name:"To do",color:"Red",unseen:3},{id:"label:bills",name:"Bills",color:"Yellow",unseen:2},{id:"label:orders",name:"Orders",color:"Teal"},{id:"label:later",name:"Read later",color:"Purple",unseen:12}],qe={title:"Design System/Mail/PhoneDrawer",component:q,args:{accounts:j,labels:oe,selectedNavId:"inbox",inboxUnseen:13,outboxToCheck:2,onSelectNav:_(),footer:a.jsx(v,{icon:a.jsx(ae,{}),label:"Install app"})},beforeEach:()=>localStorage.removeItem("remit.nav.drawer.labels"),globals:{viewport:{value:"mobile",isRotated:!1}},decorators:[e=>a.jsx("div",{className:"bg-card px-3",children:a.jsx(e,{})})]},h={args:{defaultAccountId:"studio"},play:async({args:e,canvasElement:t})=>{const r=C(t),n=i=>r.getByRole("button",{name:i}).getAttribute("aria-expanded");await p([n("Personal"),n("Studio")]).toEqual(["false","true"]),await A.click(r.getByRole("button",{name:"Personal"})),await p([n("Personal"),n("Studio")]).toEqual(["true","false"]),await A.click(r.getByRole("button",{name:"School, 2 unread"})),await p(e.onSelectNav).toHaveBeenCalledWith("personal/Family/School")}},w={play:async({canvasElement:e,mount:t})=>{await t();const r=C(e),n=()=>r.getByRole("button",{name:"Labels"});await p(r.queryByRole("button",{name:/^Bills/})).toBeNull(),await A.click(n()),await p(r.getByRole("button",{name:/^Bills/})).toBeVisible(),await t(),await p(n()).toHaveAttribute("aria-expanded","true")}},g={args:{selectedNavId:"label:bills"},play:async({canvasElement:e})=>{const t=C(e).getByRole("button",{name:"Labels"});await p(t).toHaveAttribute("aria-current","true"),await A.click(t),await p(t).not.toHaveAttribute("aria-current")}},B={args:{selectedNavId:"studio/Clients/Harbour museum"}},y={args:{defaultAccountId:"studio",accounts:[{...j[0],muted:!0},{...j[1],mailboxes:[c("studio","Inbox",{role:"inbox",note:{kind:"failure",text:"Couldn't mark as read"}}),c("studio","Team",{note:{kind:"unavailable",text:"The mail server refuses to open this folder."}})]}]}},E={args:{accounts:j.map(e=>({...e,status:"loading",mailboxes:[]}))}},T={args:{accounts:j.map(e=>({...e,status:"error",mailboxes:[],onRetry:_()}))}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source},description:{story:"One account is open. Opening the other closes it and puts it last.",...h.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement,
    mount
  }) => {
    await mount();
    const drawer = within(canvasElement);
    const row = () => drawer.getByRole("button", {
      name: "Labels"
    });
    await expect(drawer.queryByRole("button", {
      name: /^Bills/
    })).toBeNull();
    await userEvent.click(row());
    await expect(drawer.getByRole("button", {
      name: /^Bills/
    })).toBeVisible();
    await mount();
    await expect(row()).toHaveAttribute("aria-expanded", "true");
  }
}`,...w.parameters?.docs?.source},description:{story:"The labels wait behind one row, and the next drawer opens as this one was left.",...w.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "label:bills"
  },
  play: async ({
    canvasElement
  }) => {
    const row = within(canvasElement).getByRole("button", {
      name: "Labels"
    });
    await expect(row).toHaveAttribute("aria-current", "true");
    await userEvent.click(row);
    await expect(row).not.toHaveAttribute("aria-current");
  }
}`,...g.parameters?.docs?.source},description:{story:"Folded, the row stands for the label that is open.",...g.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  args: {
    selectedNavId: "studio/Clients/Harbour museum"
  }
}`,...B.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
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
}`,...y.parameters?.docs?.source},description:{story:"A folder that can't be opened says why, and a muted account says it is muted.",...y.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: accounts.map(each => ({
      ...each,
      status: "loading",
      mailboxes: []
    }))
  }
}`,...E.parameters?.docs?.source}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  args: {
    accounts: accounts.map(each => ({
      ...each,
      status: "error",
      mailboxes: [],
      onRetry: fn()
    }))
  }
}`,...T.parameters?.docs?.source}}};const _e=["Default","Labels","InALabel","InAFolder","Trouble","Loading","LoadError"];export{h as Default,B as InAFolder,g as InALabel,w as Labels,T as LoadError,E as Loading,y as Trouble,_e as __namedExportsOrder,qe as default};
