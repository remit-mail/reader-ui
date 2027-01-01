import{j as e,r as b}from"./iframe-wrmODriB.js";import{a as F}from"./folder-tree-DSOoVelb.js";import{r as q,c as V}from"./folder-role-Bj_clm3I.js";import{A as z,b as M}from"./alert-B-HMsB2R.js";import{B as k}from"./button-C3pL_-zL.js";import{I as U}from"./input-Dl-F1azk.js";import{S as G,a as J,b as K,c as Q,d as W}from"./select-BBsSm92K.js";import{F as Y}from"./folder-Cvz8xxn1.js";import{C as Z}from"./check-C2zXITCu.js";import{T as ee}from"./triangle-alert-_kawEMNS.js";import"./preload-helper-PPVm8Dsz.js";import"./inbox-FgrH2rNO.js";import"./createLucideIcon-r-G-k1tZ.js";import"./file-text-D1BRCAQg.js";import"./send-l2_KIt0c.js";import"./archive-AistZemy.js";import"./octagon-alert-BtD9B7wH.js";import"./trash-BOTUFfr_.js";import"./star-Da6V-JXp.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useValueChanged-BhDj7db-.js";import"./chevron-down-i4Ub_Zzh.js";import"./chevron-up-KJemHYrQ.js";import"./visuallyHidden-BsIGJQ4u.js";import"./ItemIndicator-e1XpbtlZ.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./serializeValue-B8e3iXO-.js";import"./isElementDisabled-CwHw_lZC.js";import"./useControlled-DINU6rKk.js";import"./useOpenInteractionType-CBpKvQii.js";import"./scrollEdges-B1z1biza.js";import"./clamp-DyuOe9kr.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./useScrollLock-Cejt4QBI.js";import"./inertValue-BmLeUZ14.js";import"./CompositeList-CNNy3XjV.js";import"./usePositioner-CW6GjuD9.js";import"./DirectionContext-CdUgSuM5.js";import"./ToolbarRootContext-DT2Fq9n9.js";import"./composite-DDjo2qYd.js";const re=["inbox","drafts","sent","archive","junk","trash"],se={mailboxId:null,source:"None"};function oe(r){const a=r.messageCount===1?"msg":"msgs";return`${F(r.providerPath,r.hierarchyDelimiter)} · ${r.messageCount} ${a}`}const B=r=>`${r} ${r===1?"message":"messages"}`,te=(r,a)=>r==="Appointed"?"Chosen by you":r==="Detected"?"Detected automatically":r==="Flagged"?`The mail server marks it as ${a}`:r==="Reserved"?"The account's own INBOX":"Matched by name, not confirmed";function ae({role:r,folders:a,appointment:d,displayName:g,onAppoint:f,onRename:x}){const[u,v]=b.useState(g),h=b.useRef(null),n=b.useRef(!1),s=b.useId(),{mailboxId:l,source:c,staleFolderPath:L}=d,t=a.find(o=>o.mailboxId===l)??null,C=a.map(o=>({value:o.mailboxId,label:oe(o)})),p=V(r),X=t!=null&&u.trim()!==g.trim();b.useEffect(()=>{!n.current||c==="Proposed"||(n.current=!1,h.current?.focus())},[c]);const A=(()=>{if(c==="None"){const o=r==="trash"?" Deleting mail needs one.":"";return e.jsx("span",{id:s,className:"pl-[7.5rem] text-xs text-muted-foreground",children:`Not set — pick the folder this account uses for ${p}.${o}`})}return c==="Stale"||!t?null:e.jsx("span",{id:s,className:"truncate pl-[7.5rem] text-xs text-faint",title:t.providerPath,children:`${te(c,p)} · ${t.providerPath} · ${B(t.messageCount)}`})})(),_=r==="trash"?" Deleting mail is stopped until you pick another one.":t?` reader is using ${F(t.providerPath,t.hierarchyDelimiter)} instead.`:"",H=`The folder you chose for ${p}${L?` — ${L} —`:""} is gone from the mail server.${_}`;return e.jsxs("div",{className:"flex flex-col gap-1 border-b border-border px-3 py-2.5 last:border-b-0",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs("span",{className:"flex w-28 shrink-0 items-center gap-2 text-dense font-medium text-foreground",children:[q(r),p]}),e.jsxs(G,{items:C,value:t?.mailboxId??null,onValueChange:o=>o&&f(r,o),children:[e.jsx(J,{ref:h,className:"w-56 shrink-0","aria-label":`Folder for ${p}`,"aria-describedby":A||c==="Stale"?s:void 0,children:e.jsx(K,{placeholder:"Choose a folder"})}),e.jsx(Q,{children:C.map(o=>e.jsx(W,{value:o.value,children:o.label},o.value))})]}),c==="Proposed"&&t&&e.jsx(k,{variant:"secondary",size:"sm",className:"shrink-0",onClick:()=>{n.current=!0,f(r,t.mailboxId)},children:`Set as ${p}`}),t&&x&&e.jsxs(e.Fragment,{children:[e.jsx(U,{className:"flex-1",value:u,placeholder:p,"aria-label":`Display name for ${p}`,onChange:o=>v(o.target.value)}),X&&e.jsx(k,{variant:"ghost",size:"icon-sm",className:"shrink-0","aria-label":"Save display name",onClick:()=>x(t.mailboxId,u),children:e.jsx(Z,{})})]})]}),A,c==="Stale"&&e.jsxs(z,{className:"*:[svg]:text-warning",children:[e.jsx(ee,{"aria-hidden":"true"}),e.jsxs(M,{children:[e.jsx("div",{id:s,children:H}),e.jsx(k,{variant:"secondary",size:"sm",className:"mt-2",onClick:()=>h.current?.focus(),children:"Pick a folder"})]})]})]})}function $({accountEmail:r,folders:a,appointments:d,displayNames:g={},onAppoint:f,onRename:x,roles:u=re,showOtherFolders:v=!0}){const h=new Set(Object.values(d).map(s=>s.mailboxId).filter(s=>s!=null)),n=a.filter(s=>!h.has(s.mailboxId));return e.jsxs("section",{className:"space-y-3",children:[e.jsxs("header",{className:"space-y-1",children:[e.jsxs("h2",{className:"text-dense font-semibold text-foreground",children:["Folder roles — ",r]}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Each row says where its answer came from — your choice, the mail server's own flag, or a name reader matched."})]}),e.jsx("div",{className:"rounded-md border border-border bg-card",children:u.map(s=>{const l=d[s]??se;return e.jsx(ae,{role:s,folders:a,appointment:l,displayName:l.mailboxId?g[l.mailboxId]??"":"",onAppoint:f,onRename:x},s)})}),v&&n.length>0&&e.jsxs("div",{className:"space-y-1.5",children:[e.jsx("h3",{className:"text-xs font-medium text-muted-foreground",children:"Other folders"}),e.jsx("ul",{className:"rounded-md border border-border bg-card",children:n.map(s=>e.jsxs("li",{className:"flex items-center gap-2 border-b border-border px-3 py-2 text-dense text-foreground last:border-b-0",children:[e.jsx(Y,{className:"size-4 shrink-0 text-faint"}),e.jsx("span",{className:"truncate",children:F(s.providerPath,s.hierarchyDelimiter)}),e.jsx("span",{className:"ml-auto shrink-0 text-xs text-faint",children:B(s.messageCount)})]},s.mailboxId))})]})]})}$.__docgenInfo={description:`The per-account folder-roles settings section. Lists the canonical roles,
each appointing one existing folder, then the leftover unappointed folders as
plain folders. Controlled — the caller owns the appointment map and routes
each change back. Pure kit primitives (Select/Input/Button).

A canonical role is mandatory, so the picker has no unset: a wrong
appointment is fixed by pointing the role at another folder. The only thing
a row can offer besides a folder is a disabled placeholder, and only until
the role has one.`,methods:[],displayName:"RoleAppointmentList",props:{accountEmail:{required:!0,tsType:{name:"string"},description:""},folders:{required:!0,tsType:{name:"unknown"},description:"Every folder the account exposes (candidates for any role)."},appointments:{required:!0,tsType:{name:"Readonly",elements:[{name:"Record",elements:[{name:"string"},{name:"RoleAppointment"}],raw:"Record<string, RoleAppointment>"}],raw:"Readonly<Record<string, RoleAppointment>>"},description:"role → what fills it and where that answer came from."},displayNames:{required:!1,tsType:{name:"Readonly",elements:[{name:"Record",elements:[{name:"string"},{name:"string"}],raw:"Record<string, string>"}],raw:"Readonly<Record<string, string>>"},description:"mailboxId → committed display-name override.",defaultValue:{value:"{}",computed:!1}},onAppoint:{required:!0,tsType:{name:"signature",type:"function",raw:"(role: FolderRole, mailboxId: string) => void",signature:{arguments:[{type:{name:"FolderRole"},name:"role"},{type:{name:"string"},name:"mailboxId"}],return:{name:"void"}}},description:""},onRename:{required:!1,tsType:{name:"signature",type:"function",raw:"(mailboxId: string, name: string) => void",signature:{arguments:[{type:{name:"string"},name:"mailboxId"},{type:{name:"string"},name:"name"}],return:{name:"void"}}},description:""},roles:{required:!1,tsType:{name:"unknown"},description:"",defaultValue:{value:`[
	"inbox",
	"drafts",
	"sent",
	"archive",
	"junk",
	"trash",
]`,computed:!1}},showOtherFolders:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"true",computed:!1}}}};const i=[{mailboxId:"mb-inbox",providerPath:"INBOX",hierarchyDelimiter:"/",messageCount:4821},{mailboxId:"mb-archive",providerPath:"INBOX/Archive",hierarchyDelimiter:"/",messageCount:19243},{mailboxId:"mb-concepten",providerPath:"INBOX/Concepten",hierarchyDelimiter:"/",messageCount:340},{mailboxId:"mb-deleted",providerPath:"INBOX/Deleted Messages",hierarchyDelimiter:"/",messageCount:512},{mailboxId:"mb-drafts",providerPath:"INBOX/Drafts",hierarchyDelimiter:"/",messageCount:0},{mailboxId:"mb-news",providerPath:"INBOX/Nieuwsbrieven",hierarchyDelimiter:"/",messageCount:2870},{mailboxId:"mb-sent",providerPath:"INBOX/Sent",hierarchyDelimiter:"/",messageCount:0},{mailboxId:"mb-sent-messages",providerPath:"INBOX/Sent Messages",hierarchyDelimiter:"/",messageCount:6105},{mailboxId:"mb-spam",providerPath:"INBOX/Spam",hierarchyDelimiter:"/",messageCount:88}],y=r=>({mailboxId:r,source:"Appointed"}),m={inbox:{mailboxId:"mb-inbox",source:"Reserved"},drafts:y("mb-concepten"),sent:y("mb-sent-messages"),archive:y("mb-archive"),junk:y("mb-spam"),trash:y("mb-deleted")};function ne({folders:r,initial:a,setup:d=!1}){const[g,f]=b.useState(a),[x,u]=b.useState({}),v=(n,s)=>{f(l=>({...l,[n]:{mailboxId:s,source:"Appointed"}}))},h=(n,s)=>u(l=>({...l,[n]:s.trim()}));return e.jsx("div",{className:"max-w-3xl p-8",children:e.jsx($,{accountEmail:"hostnet-user@example.com",folders:r,appointments:g,displayNames:x,onAppoint:v,onRename:d?void 0:h,roles:d?["trash","sent","drafts","archive"]:void 0,showOtherFolders:!d})})}const ar={title:"Design System/Settings/RoleAppointmentList",component:ne},S={args:{folders:i,initial:m}},I={args:{folders:i,initial:{...m,drafts:{mailboxId:"mb-drafts",source:"Flagged"},sent:{mailboxId:"mb-sent",source:"Flagged"}}}},N={name:"appointed",args:{folders:i,initial:m}},T={name:"flagged",args:{folders:i,initial:{...m,trash:{mailboxId:"mb-deleted",source:"Flagged"}}}},E={name:"detected",args:{folders:i,initial:{...m,trash:{mailboxId:"mb-deleted",source:"Detected"}}}},D={name:"reserved",args:{folders:i,initial:{...m,inbox:{mailboxId:"mb-inbox",source:"Reserved"}}}},O={name:"proposed",args:{folders:i,initial:{...m,trash:{mailboxId:"mb-deleted",source:"Proposed"}}}},R={name:"proposed throughout",args:{folders:i,initial:{inbox:{mailboxId:"mb-inbox",source:"Reserved"},drafts:{mailboxId:"mb-concepten",source:"Proposed"},sent:{mailboxId:"mb-sent-messages",source:"Proposed"},archive:{mailboxId:"mb-archive",source:"Proposed"},junk:{mailboxId:"mb-spam",source:"Proposed"},trash:{mailboxId:"mb-deleted",source:"Proposed"}}}},P={name:"stale",args:{folders:i,initial:{...m,trash:{mailboxId:null,source:"Stale",staleFolderPath:"INBOX/Prullenbak"}}}},w={name:"none",args:{folders:i,initial:{...m,trash:{mailboxId:null,source:"None"},archive:{mailboxId:null,source:"None"}}}},j={args:{...S.args,setup:!0}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  args: {
    folders: HOSTNET_FOLDERS,
    initial: SETTLED
  }
}`,...S.parameters?.docs?.source},description:{story:'The intended end state: each role points at the folder that holds the mail —\nDrafts → Concepten · 340, not the empty `INBOX/Drafts`; Sent → Sent Messages.\nThe empty look-alikes drop to "Other folders".',...S.parameters?.docs?.description}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      drafts: {
        mailboxId: "mb-drafts",
        source: "Flagged"
      },
      sent: {
        mailboxId: "mb-sent",
        source: "Flagged"
      }
    }
  }
}`,...I.parameters?.docs?.source},description:{story:"Flag-first proposal before the user corrects it: detection appointed the\n`\\Drafts`-flagged but empty `INBOX/Drafts` (0) and the empty `INBOX/Sent`.\nThe picker counts reveal the real folders so the user can re-appoint.",...I.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "appointed",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: SETTLED
  }
}`,...N.parameters?.docs?.source},description:{story:"`Appointed` — a person decided, and the row says so. Every picker offers\nfolders only: a canonical role is mandatory, so a wrong choice is fixed by\nnaming another folder, never by clearing the row.",...N.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "flagged",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      trash: {
        mailboxId: "mb-deleted",
        source: "Flagged"
      }
    }
  }
}`,...T.parameters?.docs?.source},description:{story:"`Flagged` — the mail server's own SPECIAL-USE flag, not a guess.",...T.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "detected",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      trash: {
        mailboxId: "mb-deleted",
        source: "Detected"
      }
    }
  }
}`,...E.parameters?.docs?.source},description:{story:"`Detected` — an unambiguous automatic appointment, not a proposal.",...E.parameters?.docs?.description}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "reserved",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      inbox: {
        mailboxId: "mb-inbox",
        source: "Reserved"
      }
    }
  }
}`,...D.parameters?.docs?.source},description:{story:"`Reserved` — INBOX is the one role the protocol names for us.",...D.parameters?.docs?.description}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "proposed",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      trash: {
        mailboxId: "mb-deleted",
        source: "Proposed"
      }
    }
  }
}`,...O.parameters?.docs?.source},description:{story:"`Proposed` — a name matched. Nobody confirmed it, and the row does not\npretend otherwise. `Set as Trash` commits the folder the picker already\nshows, which re-picking that same option cannot do.",...O.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "proposed throughout",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      inbox: {
        mailboxId: "mb-inbox",
        source: "Reserved"
      },
      drafts: {
        mailboxId: "mb-concepten",
        source: "Proposed"
      },
      sent: {
        mailboxId: "mb-sent-messages",
        source: "Proposed"
      },
      archive: {
        mailboxId: "mb-archive",
        source: "Proposed"
      },
      junk: {
        mailboxId: "mb-spam",
        source: "Proposed"
      },
      trash: {
        mailboxId: "mb-deleted",
        source: "Proposed"
      }
    }
  }
}`,...R.parameters?.docs?.source},description:{story:`Density check: a server that advertises no SPECIAL-USE flags, so every role
but INBOX rests on a name match alone. Each row carries its own commit, so
the screen stays a list rather than five stacked callouts.`,...R.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "stale",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      trash: {
        mailboxId: null,
        source: "Stale",
        staleFolderPath: "INBOX/Prullenbak"
      }
    }
  }
}`,...P.parameters?.docs?.source},description:{story:"`Stale` — the folder the user chose is gone from the mail server. The one row\nrepresenting a broken decision, so it is a callout with its repair rather\nthan a subtitle. Deleting mail is stopped until Trash is repaired.",...P.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "none",
  args: {
    folders: HOSTNET_FOLDERS,
    initial: {
      ...SETTLED,
      trash: {
        mailboxId: null,
        source: "None"
      },
      archive: {
        mailboxId: null,
        source: "None"
      }
    }
  }
}`,...w.parameters?.docs?.source},description:{story:'`None` — a decision waiting to be made. No icon, no danger colour. Trash and\nArchive show the disabled "Choose a folder" placeholder; the settled rows\naround them have no such option left to fall back to.',...w.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  args: {
    ...Hostnet.args,
    setup: true
  }
}`,...j.parameters?.docs?.source},description:{story:"Setup confirms the four operational roles without editing sidebar names.",...j.parameters?.docs?.description}}};const nr=["Hostnet","ProposedDefaults","AppointedSource","FlaggedSource","DetectedSource","ReservedSource","ProposedSource","ProposedThroughout","StaleSource","NoneSource","Setup"];export{N as AppointedSource,E as DetectedSource,T as FlaggedSource,S as Hostnet,w as NoneSource,I as ProposedDefaults,O as ProposedSource,R as ProposedThroughout,D as ReservedSource,j as Setup,P as StaleSource,nr as __namedExportsOrder,ar as default};
