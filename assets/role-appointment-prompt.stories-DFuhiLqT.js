import{r as h,j as x}from"./iframe-CupnK-LR.js";import{R as T}from"./role-appointment-prompt-BrNRMkpi.js";import"./preload-helper-PPVm8Dsz.js";import"./loader-circle-CY2Txv76.js";import"./createLucideIcon-DFQQEYhr.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./failure-alert-Dteuzayf.js";import"./circle-alert-CZCU8PJ6.js";import"./triangle-alert-DZtnsUo5.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./button-link-D9aA2oKO.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-CUDljE4a.js";import"./folder-tree-picker-7qONSZFQ.js";import"./search-CoCkLMJ7.js";import"./folder-tree-lS__Eg2V.js";import"./folder-tree-focus-BmgZbGbv.js";import"./folder-row-DzScOWgz.js";import"./check-DbeHJhw9.js";import"./chevron-right-oASp2gMu.js";import"./folder-C2xCYi2l.js";import"./new-folder-action-DneCtUOv.js";import"./new-folder-form-hsSgkSGe.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./input-group-BMNfQXvW.js";import"./notice-place-CvJ6_FIs.js";import"./side-panel-BKVDYsmJ.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./overlay-scope-CKKTfPOi.js";import"./RightPanel-BFk7Dsp0.js";import"./pane-CLwQT48q.js";import"./Sheet-KXT8gwS-.js";import"./FloatingRootStore-DIWVuHBm.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./useControlled-B6t5pF-q.js";import"./DialogTitle-BkIqNdg-.js";import"./inertValue-C8JTnffY.js";import"./useScrollLock-DoaUIQ7f.js";import"./store-BXstjXp3.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./composite-f_NqReR6.js";import"./DialogRoot-CwcdkncA.js";const{expect:g,screen:b,waitFor:v}=__STORYBOOK_MODULE_TEST__,B=[{id:"mb-inbox",label:"INBOX",path:"INBOX",messageCount:4821},{id:"mb-archive",label:"Archive",path:"Archive",messageCount:19243},{id:"mb-deleted",label:"INBOX/Deleted Messages",path:"INBOX/Deleted Messages",messageCount:512},{id:"mb-prullenbak",label:"Prullenbak",path:"Prullenbak",messageCount:0},{id:"mb-spam",label:"Spam",path:"Spam",messageCount:88}];function O({initialSelectedId:p,phaseCycle:e,...u}){const[f,k]=h.useState(p),[y,I]=h.useState(0);return h.useEffect(()=>{if(!e||e.length<2)return;const S=setInterval(()=>I(w=>(w+1)%e.length),2200);return()=>clearInterval(S)},[e]),x.jsx(T,{...u,open:!0,folders:B,delimiter:"/",phase:e?.[y]??u.phase,selectedId:f,onSelect:k,onConfirm:()=>{},onCancel:()=>{}})}const Ne={title:"Design System/Mail/RoleAppointmentPrompt",component:O},m={kind:"choosing"},t={name:"none",args:{reason:"none",action:{kind:"delete",count:12},phase:m,accountEmail:"hostnet-user@example.com"}},a={name:"stale",args:{reason:"stale",action:{kind:"delete",count:12},staleFolderLabel:"Prullenbak",phase:m}},n={name:"unconfirmed",args:{reason:"unconfirmed",action:{kind:"emptyTrash"},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",initialSelectedId:"mb-deleted",phase:m}},r={...n,name:"unconfirmed — phone",globals:{viewport:{value:"mobile"}},play:async()=>{for(const p of["Cancel","Set as Trash","Close"]){const{height:e}=(await b.findByRole("button",{name:p})).getBoundingClientRect();await g(e).toBeGreaterThanOrEqual(44)}await v(()=>g(b.getByText(/^Confirm INBOX\/Deleted/)).toHaveFocus())}},o={name:"unconfirmed — delete in place",args:{reason:"unconfirmed",action:{kind:"delete",count:3},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",guessedMailboxId:"mb-deleted",initialSelectedId:"mb-deleted",phase:m}},s={name:"unconfirmed — delete into another folder",args:{reason:"unconfirmed",action:{kind:"delete",count:3},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",guessedMailboxId:"mb-deleted",initialSelectedId:"mb-prullenbak",phase:m}},i={name:"unconfirmed — delete in place, acting",args:{reason:"unconfirmed",action:{kind:"delete",count:3},trashFolderLabel:"INBOX/Deleted Messages",trashRoleLabel:"Prullenbak",guessedMailboxId:"mb-deleted",initialSelectedId:"mb-deleted",phase:{kind:"acting"}}},d={name:"pending",args:{reason:"none",action:{kind:"delete",count:12},initialSelectedId:"mb-prullenbak",phase:{kind:"appointing"},phaseCycle:[{kind:"appointing"},{kind:"acting"}]}},l={name:"appoint-failed",args:{reason:"none",action:{kind:"delete",count:12},initialSelectedId:"mb-prullenbak",phase:{kind:"appoint-failed",message:"The mail server refused the folder appointment."}}},c={name:"appoint-refused-pending-mailbox",args:{reason:"none",action:{kind:"delete",count:12},initialSelectedId:"mb-prullenbak",phase:{kind:"appoint-failed",message:"Prullenbak is still being created on the mail server. Wait for it to finish, then try again."}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source},description:{story:"A delete refused because the account has no Trash at all. A first choice.",...t.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source},description:{story:`A delete refused because the folder the user chose is gone. The description
names it, so a rename (pick the renamed one) is told from a deletion.`,...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source},description:{story:`Empty Trash on a folder reader only matched by name. The guess starts
selected, so the common case is one tap. The confirm only sets the folder:
how many messages are erased is asked after it, over the folder itself.`,...n.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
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
}`,...r.parameters?.docs?.source},description:{story:"On a phone every button fits a thumb, and no field brings up the keyboard.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source},description:{story:`A delete refused because the rows are already inside the folder reader only
matched by name: confirming it expunges them where they sit, so the copy says
"delete", never "empty", and the confirm is the danger variant.`,...o.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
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
}`,...s.parameters?.docs?.source},description:{story:`The same refusal answered with a different folder. The rows are not in that
one, so the delete moves them there and the confirm is not destructive.`,...s.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source},description:{story:`That confirm in flight. It says the rows are being erased where they sit —
"moving them to Deleted Messages" would narrate the opposite.`,...i.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...d.parameters?.docs?.source},description:{story:`Two writes behind one press, and the story steps through both: the
appointment, then the delete it unblocks. Neither has a way out — the write
has left, and cancelling a half-applied ceremony is worse than waiting.`,...d.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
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
}`,...l.parameters?.docs?.source},description:{story:"The write failed. The picker stays, the selection stays, the confirm stays pressable.",...l.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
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
}`,...c.parameters?.docs?.source},description:{story:`The folder was made in the picker and the mail server has not confirmed it
yet. A different sentence with a different remedy from a network failure —
waiting fixes this one, retrying does not.`,...c.parameters?.docs?.description}}};const Ee=["None","Stale","Unconfirmed","UnconfirmedPhone","UnconfirmedDelete","UnconfirmedDeleteElsewhere","UnconfirmedDeleteInFlight","Pending","AppointFailed","AppointRefusedPendingMailbox"];export{l as AppointFailed,c as AppointRefusedPendingMailbox,t as None,d as Pending,a as Stale,n as Unconfirmed,o as UnconfirmedDelete,s as UnconfirmedDeleteElsewhere,i as UnconfirmedDeleteInFlight,r as UnconfirmedPhone,Ee as __namedExportsOrder,Ne as default};
