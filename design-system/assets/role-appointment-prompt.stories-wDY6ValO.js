import{r as m,j as t}from"./iframe-wrmODriB.js";import{D as W}from"./layout-breakpoints-B9fiK4Ag.js";import{u as H}from"./use-match-media-BpMfV3et.js";import{F as Y}from"./failure-alert-CNfo3E6S.js";import{F as G}from"./folder-tree-picker-B1cP0pxD.js";import{N as K}from"./notice-place-DAi8IUt5.js";import{S as B}from"./side-panel-B4Yx6fUG.js";import{B as M}from"./button-C3pL_-zL.js";import{L as z}from"./loader-circle-ml-O-Y8j.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./button-link-DiBkZBzz.js";import"./alert-B-HMsB2R.js";import"./index-BFE4cMjq.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";import"./folder-tree-DSOoVelb.js";import"./folder-tree-focus-BLWHdoRW.js";import"./folder-row-BvYSkhfe.js";import"./chevron-right-CpQ_qf9R.js";import"./check-C2zXITCu.js";import"./folder-Cvz8xxn1.js";import"./new-folder-action-BRlfjv3i.js";import"./new-folder-form-ClFlmwaQ.js";import"./field-DB9wt-GR.js";import"./input-Dl-F1azk.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useTimeout-CCzm40A2.js";import"./useOnMount-Cq9AWpC8.js";import"./useLabelableId-DZG7i3L4.js";import"./reason-parts-_Kal8T7D.js";import"./useValueChanged-BhDj7db-.js";import"./input-group-CIyk-sU2.js";import"./search-OmYpbYrp.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./overlay-scope-CbKwjTvH.js";import"./RightPanel-BdzWwm40.js";import"./pane-CLwQT48q.js";import"./Sheet-CdfZaET2.js";import"./FloatingRootStore-BA21whmY.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./DialogRoot-DAF3UKF_.js";const Q=n=>n===1?"message":"messages",N=n=>`${n.toLocaleString()} ${Q(n)}`,C=n=>n.kind==="delete"?`Set as Trash and delete ${N(n.count)}`:"Set as Trash",J=n=>n.kind==="delete"?"Nothing has been deleted.":"Nothing has been emptied.",V=(n,e,r={})=>{const{trashFolderLabel:a,trashRoleLabel:p="Trash",staleFolderLabel:o}=r,i=J(e);if(n==="none")return{title:"No folder is set as Trash",description:`${i} Remit files deleted mail in the folder you set as Trash, and this account has none.`,pickerPrompt:"Which folder does this account use for deleted mail?",confirmLabel:C(e),cancelLabel:"Cancel"};if(n==="stale")return{title:"The Trash folder you chose is gone",description:o?`${i} You set ${o} as this account's Trash and it is no longer on the mail server — another mail app may have renamed or removed it.`:`${i} The folder you set as this account's Trash is no longer on the mail server — another mail app may have renamed or removed it.`,pickerPrompt:"Which folder should Remit use instead?",confirmLabel:C(e),cancelLabel:"Cancel"};const l=e.kind==="delete"?`Deleting ${N(e.count)} there erases them from the mail server, and that cannot be restored.`:"Emptying a folder erases everything in it from the mail server, and that cannot be restored.";return{title:"Confirm this account's Trash folder",description:a?`${i} Remit files this account's deleted mail in ${a} as ${p} because of its name — you never chose it, and the mail server doesn't mark it as Trash. ${l}`:`${i} Remit files this account's deleted mail in a folder it matched by name — you never chose it, and the mail server doesn't mark it as Trash. ${l}`,pickerPrompt:a?`Confirm ${a}, or pick the folder this account really uses.`:"Pick the folder this account really uses for deleted mail.",confirmLabel:C(e),cancelLabel:"Cancel"}},Z=(n,e,r,a)=>n.kind==="appointing"||e.kind==="emptyTrash"?{headline:"Setting the Trash folder…",status:r}:{headline:`Deleting ${N(e.count)}…`,status:a?`Erasing them from ${r}. This can't be undone.`:`Moving them to ${r}`},ee=(n,e,r,a)=>n==="unconfirmed"&&e.kind==="delete"&&r!==void 0&&a===r,E=({open:n,reason:e,action:r,folders:a,delimiter:p,trashFolderLabel:o,trashRoleLabel:i,guessedMailboxId:l,staleFolderLabel:I,accountEmail:R,phase:u,selectedId:S,onSelect:A,onCreateFolder:X,onConfirm:_,onCancel:P})=>{const q=m.useRef(null),D=m.useRef(null),U=H(W),L=u.kind==="appointing"||u.kind==="acting";m.useEffect(()=>{L&&q.current?.focus()},[L]);const F=a.find(s=>s.id===S),d=V(e,r,{trashFolderLabel:o,trashRoleLabel:i,staleFolderLabel:I}),j=ee(e,r,l,S);if(!n)return null;if(L){const s=Z(u,r,F?.label??"",j);return t.jsx(B,{open:!0,onClose:()=>{},title:d.title,children:t.jsxs("div",{ref:q,"data-escape-owner":!0,tabIndex:-1,className:"flex flex-col gap-2 pt-4 outline-none",children:[t.jsx(z,{className:"size-8 animate-spin text-link"}),t.jsx("p",{className:"text-dense font-medium text-foreground",children:s.headline}),t.jsx("p",{className:"text-xs text-muted-foreground",role:"status","aria-live":"polite",children:s.status})]})})}return t.jsxs(B,{open:!0,onClose:P,title:d.title,description:d.description,initialFocus:U?void 0:D,fill:!0,children:[t.jsxs("div",{className:"flex flex-col gap-3 px-6 pb-3",children:[R&&t.jsx("p",{className:"text-xs text-faint",children:R}),u.kind==="appoint-failed"&&t.jsx(Y,{title:u.message}),t.jsx("p",{ref:D,tabIndex:-1,className:"text-sm outline-none",children:d.pickerPrompt})]}),t.jsx("div",{className:"flex min-h-0 flex-1 overflow-hidden px-3",children:t.jsx(G,{folders:a,selectedId:S,delimiter:p,onSelect:A,onCreateFolder:e==="none"?X:void 0,onCancel:P,labels:{treeAriaLabel:"Folders on this account",optionLabel:s=>`Set ${s.label}${s.messageCount===void 0?"":`, ${s.messageCount} messages`}, as Trash`}})}),t.jsx(K,{}),t.jsxs("div",{className:"flex flex-wrap gap-2 px-6 py-4 [&_button]:min-h-11 desktop:[&_button]:min-h-0",children:[t.jsx(M,{variant:"secondary",onClick:P,children:d.cancelLabel}),F&&t.jsx(M,{variant:j?"destructive":"default",onClick:()=>_(F.id),children:t.jsx("span",{className:"truncate",children:d.confirmLabel})})]})]})};E.__docgenInfo={description:`The refused action's own panel: it says what stopped and that nothing
changed, offers the account's real folders with their counts, and completes
the original action from the same confirm that appoints the folder.

Controlled — the app owns both writes. The confirm mounts only once a folder
is chosen, so a confirm is never on screen disabled; Cancel is always there,
so there is always a way out that changes nothing.`,methods:[],displayName:"RoleAppointmentPrompt",props:{open:{required:!0,tsType:{name:"boolean"},description:""},reason:{required:!0,tsType:{name:"union",raw:'"none" | "stale" | "unconfirmed"',elements:[{name:"literal",value:'"none"'},{name:"literal",value:'"stale"'},{name:"literal",value:'"unconfirmed"'}]},description:""},action:{required:!0,tsType:{name:"union",raw:`| { kind: "delete"; count: number }
| { kind: "emptyTrash" }`,elements:[{name:"signature",type:"object",raw:'{ kind: "delete"; count: number }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"delete"',required:!0}},{key:"count",value:{name:"number",required:!0}}]}},{name:"signature",type:"object",raw:'{ kind: "emptyTrash" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"emptyTrash"',required:!0}}]}}]},description:""},folders:{required:!0,tsType:{name:"unknown"},description:"The account's real folders, with counts — a real Trash is told from an empty look-alike by its count."},delimiter:{required:!0,tsType:{name:"string"},description:""},trashFolderLabel:{required:!1,tsType:{name:"string"},description:"`unconfirmed`: the real provider path of the folder reader guessed."},trashRoleLabel:{required:!1,tsType:{name:"string"},description:"Translated role label, kept separate from the provider path."},guessedMailboxId:{required:!1,tsType:{name:"string"},description:"`unconfirmed`: that same folder, by id. Confirming it completes a delete of\nrows already inside it, which erases them rather than moving them."},staleFolderLabel:{required:!1,tsType:{name:"string"},description:"`stale`: the folder that vanished from the mail server."},accountEmail:{required:!1,tsType:{name:"string"},description:"Only on instances holding more than one account."},phase:{required:!0,tsType:{name:"union",raw:`| { kind: "choosing" }
| { kind: "appointing" }
| { kind: "acting" }
| {
		kind: "appoint-failed";
		message: string;
  }`,elements:[{name:"signature",type:"object",raw:'{ kind: "choosing" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"choosing"',required:!0}}]}},{name:"signature",type:"object",raw:'{ kind: "appointing" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"appointing"',required:!0}}]}},{name:"signature",type:"object",raw:'{ kind: "acting" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"acting"',required:!0}}]}},{name:"signature",type:"object",raw:`{
kind: "appoint-failed";
message: string;
}`,signature:{properties:[{key:"kind",value:{name:"literal",value:'"appoint-failed"',required:!0}},{key:"message",value:{name:"string",required:!0}}]}}]},description:""},selectedId:{required:!1,tsType:{name:"string"},description:""},onSelect:{required:!0,tsType:{name:"signature",type:"function",raw:"(mailboxId: string) => void",signature:{arguments:[{type:{name:"string"},name:"mailboxId"}],return:{name:"void"}}},description:""},onCreateFolder:{required:!1,tsType:{name:'FolderTreePickerProps["onCreateFolder"]',raw:'FolderTreePickerProps["onCreateFolder"]'},description:"Wired for `none` only: a repair must not make a second empty Trash."},onConfirm:{required:!0,tsType:{name:"signature",type:"function",raw:"(mailboxId: string) => void",signature:{arguments:[{type:{name:"string"},name:"mailboxId"}],return:{name:"void"}}},description:""},onCancel:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};const{expect:O,screen:$,waitFor:ne}=__STORYBOOK_MODULE_TEST__,te=[{id:"mb-inbox",label:"INBOX",path:"INBOX",messageCount:4821},{id:"mb-archive",label:"Archive",path:"Archive",messageCount:19243},{id:"mb-deleted",label:"INBOX/Deleted Messages",path:"INBOX/Deleted Messages",messageCount:512},{id:"mb-prullenbak",label:"Prullenbak",path:"Prullenbak",messageCount:0},{id:"mb-spam",label:"Spam",path:"Spam",messageCount:88}];function re({initialSelectedId:n,phaseCycle:e,...r}){const[a,p]=m.useState(n),[o,i]=m.useState(0);return m.useEffect(()=>{if(!e||e.length<2)return;const l=setInterval(()=>i(I=>(I+1)%e.length),2200);return()=>clearInterval(l)},[e]),t.jsx(E,{...r,open:!0,folders:te,delimiter:"/",phase:e?.[o]??r.phase,selectedId:a,onSelect:p,onConfirm:()=>{},onCancel:()=>{}})}const ln={title:"Design System/Mail/RoleAppointmentPrompt",component:re},w={kind:"choosing"},h={name:"none",args:{reason:"none",action:{kind:"delete",count:12},phase:w,accountEmail:"hostnet-user@example.com"}},f={name:"stale",args:{reason:"stale",action:{kind:"delete",count:12},staleFolderLabel:"Prullenbak",phase:w}},c={name:"unconfirmed",args:{reason:"unconfirmed",action:{kind:"emptyTrash"},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",initialSelectedId:"mb-deleted",phase:w}},g={...c,name:"unconfirmed — phone",globals:{viewport:{value:"mobile"}},play:async()=>{for(const n of["Cancel","Set as Trash","Close"]){const{height:e}=(await $.findByRole("button",{name:n})).getBoundingClientRect();await O(e).toBeGreaterThanOrEqual(44)}await ne(()=>O($.getByText(/^Confirm INBOX\/Deleted/)).toHaveFocus())}},b={name:"unconfirmed — delete in place",args:{reason:"unconfirmed",action:{kind:"delete",count:3},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",guessedMailboxId:"mb-deleted",initialSelectedId:"mb-deleted",phase:w}},k={name:"unconfirmed — delete into another folder",args:{reason:"unconfirmed",action:{kind:"delete",count:3},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",guessedMailboxId:"mb-deleted",initialSelectedId:"mb-prullenbak",phase:w}},y={name:"unconfirmed — delete in place, acting",args:{reason:"unconfirmed",action:{kind:"delete",count:3},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",guessedMailboxId:"mb-deleted",initialSelectedId:"mb-deleted",phase:{kind:"acting"}}},v={name:"pending",args:{reason:"none",action:{kind:"delete",count:12},initialSelectedId:"mb-prullenbak",phase:{kind:"appointing"},phaseCycle:[{kind:"appointing"},{kind:"acting"}]}},T={name:"appoint-failed",args:{reason:"none",action:{kind:"delete",count:12},initialSelectedId:"mb-prullenbak",phase:{kind:"appoint-failed",message:"The mail server refused the folder appointment."}}},x={name:"appoint-refused-pending-mailbox",args:{reason:"none",action:{kind:"delete",count:12},initialSelectedId:"mb-prullenbak",phase:{kind:"appoint-failed",message:"Prullenbak is still being created on the mail server. Wait for it to finish, then try again."}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "none",
  args: {
    reason: "none",
    action: {
      kind: "delete",
      count: 12
    },
    phase: choosing,
    accountEmail: "hostnet-user@example.com"
  }
}`,...h.parameters?.docs?.source},description:{story:"A delete refused because the account has no Trash at all. A first choice.",...h.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "stale",
  args: {
    reason: "stale",
    action: {
      kind: "delete",
      count: 12
    },
    staleFolderLabel: "Prullenbak",
    phase: choosing
  }
}`,...f.parameters?.docs?.source},description:{story:`A delete refused because the folder the user chose is gone. The description
names it, so a rename (pick the renamed one) is told from a deletion.`,...f.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "unconfirmed",
  args: {
    reason: "unconfirmed",
    action: {
      kind: "emptyTrash"
    },
    trashFolderLabel: "INBOX/Deleted Messages",
    trashRoleLabel: "Prullenbak",
    initialSelectedId: "mb-deleted",
    phase: choosing
  }
}`,...c.parameters?.docs?.source},description:{story:`Empty Trash on a folder reader only matched by name. The guess starts
selected, so the common case is one tap. The confirm only sets the folder:
how many messages are erased is asked after it, over the folder itself.`,...c.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  ...Unconfirmed,
  name: "unconfirmed — phone",
  globals: {
    viewport: {
      value: "mobile"
    }
  },
  play: async () => {
    for (const name of ["Cancel", "Set as Trash", "Close"]) {
      const {
        height
      } = (await screen.findByRole("button", {
        name
      })).getBoundingClientRect();
      await expect(height).toBeGreaterThanOrEqual(44);
    }
    await waitFor(() => expect(screen.getByText(/^Confirm INBOX\\/Deleted/)).toHaveFocus());
  }
}`,...g.parameters?.docs?.source},description:{story:"On a phone every button fits a thumb, and no field brings up the keyboard.",...g.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "unconfirmed — delete in place",
  args: {
    reason: "unconfirmed",
    action: {
      kind: "delete",
      count: 3
    },
    trashFolderLabel: "INBOX/Deleted Messages",
    trashRoleLabel: "Prullenbak",
    guessedMailboxId: "mb-deleted",
    initialSelectedId: "mb-deleted",
    phase: choosing
  }
}`,...b.parameters?.docs?.source},description:{story:`A delete refused because the rows are already inside the folder reader only
matched by name: confirming it expunges them where they sit, so the copy says
"delete", never "empty", and the confirm is the danger variant.`,...b.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "unconfirmed — delete into another folder",
  args: {
    reason: "unconfirmed",
    action: {
      kind: "delete",
      count: 3
    },
    trashFolderLabel: "INBOX/Deleted Messages",
    trashRoleLabel: "Prullenbak",
    guessedMailboxId: "mb-deleted",
    initialSelectedId: "mb-prullenbak",
    phase: choosing
  }
}`,...k.parameters?.docs?.source},description:{story:`The same refusal answered with a different folder. The rows are not in that
one, so the delete moves them there and the confirm is not destructive.`,...k.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "unconfirmed — delete in place, acting",
  args: {
    reason: "unconfirmed",
    action: {
      kind: "delete",
      count: 3
    },
    trashFolderLabel: "INBOX/Deleted Messages",
    trashRoleLabel: "Prullenbak",
    guessedMailboxId: "mb-deleted",
    initialSelectedId: "mb-deleted",
    phase: {
      kind: "acting"
    }
  }
}`,...y.parameters?.docs?.source},description:{story:`That confirm in flight. It says the rows are being erased where they sit —
"moving them to Deleted Messages" would narrate the opposite.`,...y.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "pending",
  args: {
    reason: "none",
    action: {
      kind: "delete",
      count: 12
    },
    initialSelectedId: "mb-prullenbak",
    phase: {
      kind: "appointing"
    },
    phaseCycle: [{
      kind: "appointing"
    }, {
      kind: "acting"
    }]
  }
}`,...v.parameters?.docs?.source},description:{story:`Two writes behind one press, and the story steps through both: the
appointment, then the delete it unblocks. Neither has a way out — the write
has left, and cancelling a half-applied ceremony is worse than waiting.`,...v.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "appoint-failed",
  args: {
    reason: "none",
    action: {
      kind: "delete",
      count: 12
    },
    initialSelectedId: "mb-prullenbak",
    phase: {
      kind: "appoint-failed",
      message: "The mail server refused the folder appointment."
    }
  }
}`,...T.parameters?.docs?.source},description:{story:"The write failed. The picker stays, the selection stays, the confirm stays pressable.",...T.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "appoint-refused-pending-mailbox",
  args: {
    reason: "none",
    action: {
      kind: "delete",
      count: 12
    },
    initialSelectedId: "mb-prullenbak",
    phase: {
      kind: "appoint-failed",
      message: "Prullenbak is still being created on the mail server. Wait for it to finish, then try again."
    }
  }
}`,...x.parameters?.docs?.source},description:{story:`The folder was made in the picker and the mail server has not confirmed it
yet. A different sentence with a different remedy from a network failure —
waiting fixes this one, retrying does not.`,...x.parameters?.docs?.description}}};const dn=["None","Stale","Unconfirmed","UnconfirmedPhone","UnconfirmedDelete","UnconfirmedDeleteElsewhere","UnconfirmedDeleteInFlight","Pending","AppointFailed","AppointRefusedPendingMailbox"];export{T as AppointFailed,x as AppointRefusedPendingMailbox,h as None,v as Pending,f as Stale,c as Unconfirmed,b as UnconfirmedDelete,k as UnconfirmedDeleteElsewhere,y as UnconfirmedDeleteInFlight,g as UnconfirmedPhone,dn as __namedExportsOrder,ln as default};
