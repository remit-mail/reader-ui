import{j as e,r as L}from"./iframe-wrmODriB.js";import{f as z}from"./attachment-file-qTo3Y5Tj.js";import{c as N}from"./cn-9uPUWyqs.js";import{F as A}from"./failure-alert-CNfo3E6S.js";import{P as D}from"./paperclip-Cc_b6X-y.js";import{C as S}from"./chevron-down-i4Ub_Zzh.js";import{C as P}from"./chevron-right-CpQ_qf9R.js";import{M as E}from"./mail-Dp0y4tWB.js";import{L as H}from"./loader-circle-ml-O-Y8j.js";import{D as R}from"./download-aT5sbcUN.js";import"./preload-helper-PPVm8Dsz.js";import"./button-link-DiBkZBzz.js";import"./button-C3pL_-zL.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./alert-B-HMsB2R.js";import"./triangle-alert-_kawEMNS.js";import"./createLucideIcon-r-G-k1tZ.js";import"./circle-alert-BJYr61ie.js";import"./x-ceSAjDBL.js";function M({state:t,onRetry:o}){return e.jsx(A,{title:t.title,error:t.detail,onRetry:o,retryLabel:"Try again",reportHref:t.reportUrl,"data-testid":"attachment-error",className:"m-2 w-auto"})}function F({attachment:t}){return e.jsxs("span",{className:"min-w-0 flex-1",children:[e.jsx("bdi",{className:"block truncate text-dense text-foreground",title:t.filename,children:t.filename}),e.jsxs("span",{className:"block truncate text-xs text-faint",children:[t.typeLabel," · ",z(t.sizeOctets)]})]})}function q({isDownloading:t}){return t?e.jsx(H,{className:"size-4 shrink-0 animate-spin text-faint","aria-hidden":!0}):e.jsx(R,{className:"size-4 shrink-0 text-faint","aria-hidden":!0})}function v({attachments:t,onDownload:o,hasUnlistedAttachment:b=!1,onToggleOpen:x,opened:d,className:y}){return t.length===0&&!b?null:e.jsxs("section",{"aria-label":"Attachments","data-testid":"attachment-list",className:N("space-y-1.5",y),children:[e.jsxs("h3",{className:"flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-faint",children:[e.jsx(D,{className:"size-3","aria-hidden":!0}),t.length===0?"Attachment":t.length===1?"1 attachment":`${t.length} attachments`]}),t.length>0&&e.jsx("ul",{className:"overflow-hidden rounded-md border border-border bg-card",children:t.map(a=>{const l=a.download.status==="downloading",c=a.kind==="message",s=c&&d?.attachmentId===a.attachmentId,n=m=>e.jsxs("button",{type:"button",onClick:()=>o(a.attachmentId),disabled:l,"data-testid":"attachment-download","aria-label":`Download ${a.filename}`,className:N("px-2 py-2 transition-colors hover:bg-muted disabled:cursor-progress disabled:opacity-60",m),children:[c?null:e.jsx(F,{attachment:a}),e.jsx(q,{isDownloading:l})]});return e.jsxs("li",{className:"border-t border-border first:border-t-0",children:[c?e.jsxs("div",{className:"flex items-center",children:[e.jsxs("button",{type:"button",onClick:()=>x(a.attachmentId),"aria-expanded":s,"data-testid":"attachment-open","aria-label":`${s?"Close":"Open"} ${a.filename}`,className:"flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left transition-colors hover:bg-muted",children:[s?e.jsx(S,{className:"size-4 shrink-0 text-faint","aria-hidden":!0}):e.jsx(P,{className:"size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsx(E,{className:"size-4 shrink-0 text-faint","aria-hidden":!0}),e.jsx(F,{attachment:a})]}),n("shrink-0")]}):n("flex w-full items-center gap-2 text-left"),s&&d&&e.jsx("section",{"aria-label":`Forwarded message ${a.filename}`,"data-testid":"forwarded-message",className:"border-t border-border px-3 py-3",children:d.content}),a.download.status==="failed"&&e.jsx(M,{state:a.download,onRetry:()=>o(a.attachmentId)})]},a.attachmentId)})}),b&&e.jsx("p",{role:"alert","data-testid":"attachment-unlisted",className:"rounded-md border border-border bg-card px-2 py-2 text-xs text-muted-foreground",children:"The mail server says this message carries an attachment, but none of its parts describe one. Re-sync the account from Settings; if the attachment still does not appear, the message is worth reporting."})]})}v.__docgenInfo={description:`The attachments carried by an open message: what each one is, how big it is,
and a control that saves it.

Every row is a real button. The paperclip in the section heading is the only
glyph here and it is labelled as decoration — a paperclip that looks
pressable and is not reads as a broken download, which is the failure this
list replaces (#683).`,methods:[],displayName:"AttachmentList",props:{attachments:{required:!0,tsType:{name:"unknown"},description:""},onDownload:{required:!0,tsType:{name:"signature",type:"function",raw:"(attachmentId: string) => void",signature:{arguments:[{type:{name:"string"},name:"attachmentId"}],return:{name:"void"}}},description:""},hasUnlistedAttachment:{required:!1,tsType:{name:"boolean"},description:`The message is flagged on the server as carrying an attachment that none
of its body parts describe. Says so rather than rendering nothing, which
is indistinguishable from a broken app to someone who saw the paperclip
in the list.`,defaultValue:{value:"false",computed:!1}},onToggleOpen:{required:!0,tsType:{name:"signature",type:"function",raw:"(attachmentId: string) => void",signature:{arguments:[{type:{name:"string"},name:"attachmentId"}],return:{name:"void"}}},description:"Opens or closes a `message` row."},opened:{required:!1,tsType:{name:"signature",type:"object",raw:"{ attachmentId: string; content: ReactNode }",signature:{properties:[{key:"attachmentId",value:{name:"string",required:!0}},{key:"content",value:{name:"ReactNode",required:!0}}]}},description:"The open `message` row and the forwarded message rendered under it."},className:{required:!1,tsType:{name:"string"},description:""}}};const me={title:"Design System/Mail/AttachmentList",component:v,parameters:{layout:"padded",docs:{description:{component:`The attachment list on an open message (#683). Every row saves a file, so
every row is a button; the paperclip in the heading is the only glyph and it
is decoration. Nothing here fetches — the app owns the download and hands
back per-row state, which is what makes the failure story below the same
component the app renders.`}}}},i={attachmentId:"part-2",kind:"file",filename:"Q3 board pack.pdf",typeLabel:"PDF",sizeOctets:2411724,download:{status:"idle"}},I={attachmentId:"part-3",kind:"file",filename:"site-plan.png",typeLabel:"PNG",sizeOctets:486120,download:{status:"idle"}},T={attachmentId:"part-9",kind:"message",filename:"forwarded.eml",typeLabel:"MESSAGE",sizeOctets:617,download:{status:"idle"}},C={attachmentId:"part-9-2",kind:"file",filename:"original.pdf",typeLabel:"PDF",sizeOctets:33,download:{status:"idle"}},_=()=>e.jsxs("div",{className:"space-y-3 text-dense text-foreground",children:[e.jsx("p",{children:"Original message body before forwarding."}),e.jsx(v,{attachments:[C],onDownload:()=>{},onToggleOpen:()=>{}})]}),U=900,r=({attachments:t,hasUnlistedAttachment:o,initiallyOpen:b=null})=>{const[x,d]=L.useState(t),[y,a]=L.useState(b),l=(s,n)=>d(m=>m.map(O=>O.attachmentId===s?n:O)),c=s=>{const n=x.find(m=>m.attachmentId===s);!n||n.download.status==="downloading"||(l(s,{...n,download:{status:"downloading"}}),setTimeout(()=>l(s,{...n,download:{status:"idle"}}),U))};return e.jsx(v,{attachments:x,onDownload:c,hasUnlistedAttachment:o,onToggleOpen:s=>a(n=>n===s?null:s),opened:y===null?void 0:{attachmentId:y,content:e.jsx(_,{})}})},k={render:()=>e.jsx(r,{attachments:[i]})},j={render:()=>e.jsx(r,{attachments:[i,I,{attachmentId:"part-4",kind:"file",filename:"notes.txt",typeLabel:"PLAIN",sizeOctets:812,download:{status:"idle"}},{attachmentId:"part-5",kind:"file",filename:"archive",typeLabel:"FILE",sizeOctets:1024**3+1024**2*200,download:{status:"idle"}}]})},p={render:()=>e.jsx(r,{attachments:[{...i,download:{status:"downloading"}},I]})},h={render:()=>e.jsx(r,{attachments:[{...i,download:{status:"failed",title:"This attachment is missing from storage",detail:"Remit has the message but not the file. Re-sync the account from Settings, then try again.",reportUrl:"https://github.com/remit-mail/reader/issues/new"}},I]})},u={render:()=>e.jsx(r,{attachments:[{attachmentId:"part-6",kind:"file",filename:"passwd",typeLabel:"FILE",sizeOctets:3120,download:{status:"idle"}},{attachmentId:"part-7",kind:"file",filename:"invoicegnp.exe",typeLabel:"FILE",sizeOctets:118400,download:{status:"idle"}},{attachmentId:"part-8",kind:"file",filename:`${"long-name-".repeat(11)}report.pdf`,typeLabel:"PDF",sizeOctets:44e3,download:{status:"idle"}}]})},f={render:()=>e.jsx(r,{attachments:[],hasUnlistedAttachment:!0})},g={render:()=>e.jsx(r,{attachments:[T,i]})},w={render:()=>e.jsx(r,{attachments:[T,i],initiallyOpen:"part-9"})};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[report]} />
}`,...k.parameters?.docs?.source}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[report, sitePlan, {
    attachmentId: "part-4",
    kind: "file",
    filename: "notes.txt",
    typeLabel: "PLAIN",
    sizeOctets: 812,
    download: {
      status: "idle"
    }
  }, {
    attachmentId: "part-5",
    kind: "file",
    filename: "archive",
    typeLabel: "FILE",
    sizeOctets: 1024 ** 3 + 1024 ** 2 * 200,
    download: {
      status: "idle"
    }
  }]} />
}`,...j.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[{
    ...report,
    download: {
      status: "downloading"
    }
  }, sitePlan]} />
}`,...p.parameters?.docs?.source},description:{story:"One row mid-fetch. The rows beside it are still pressable.",...p.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[{
    ...report,
    download: {
      status: "failed",
      title: "This attachment is missing from storage",
      detail: "Remit has the message but not the file. Re-sync the account from Settings, then try again.",
      reportUrl: "https://github.com/remit-mail/reader/issues/new"
    }
  }, sitePlan]} />
}`,...h.parameters?.docs?.source},description:{story:`A fetch that failed. The row keeps its control, and the alert underneath
names what broke and what to do about it — a dead click that leaves the user
guessing whether the app, the server or they themselves are at fault is the
outcome this list exists to make impossible.`,...h.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[{
    attachmentId: "part-6",
    kind: "file",
    filename: "passwd",
    typeLabel: "FILE",
    sizeOctets: 3_120,
    download: {
      status: "idle"
    }
  }, {
    attachmentId: "part-7",
    kind: "file",
    filename: "invoicegnp.exe",
    typeLabel: "FILE",
    sizeOctets: 118_400,
    download: {
      status: "idle"
    }
  }, {
    attachmentId: "part-8",
    kind: "file",
    filename: \`\${"long-name-".repeat(11)}report.pdf\`,
    typeLabel: "PDF",
    sizeOctets: 44_000,
    download: {
      status: "idle"
    }
  }]} />
}`,...u.parameters?.docs?.source},description:{story:"Names written to deceive, as `sanitizeAttachmentFilename` leaves them. The\nsenders wrote `../../../etc/passwd`, `invoice<RLO>gnp.exe` — which renders as\n`invoiceexe.png` with the override intact — and 400 characters of padding.\nThe list shows exactly the name the file is saved under, so what is read is\nwhat lands.",...u.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[]} hasUnlistedAttachment />
}`,...f.parameters?.docs?.source},description:{story:`The mail server flagged the message as carrying an attachment, but no body
part describes one. Saying nothing here is what made the original paperclip
read as broken.`,...f.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[forwarded, report]} />
}`,...g.parameters?.docs?.source},description:{story:`A forwarded message, carried whole (message/rfc822). It is listed under its
own name and opens in place; the PDF it carries belongs to it, so it is not
a row of the outer list.`,...g.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <Harness attachments={[forwarded, report]} initiallyOpen="part-9" />
}`,...w.parameters?.docs?.source},description:{story:"The forwarded message opened: its body and its own attachment list.",...w.parameters?.docs?.description}}};const pe=["OneAttachment","SeveralAttachments","Downloading","DownloadFailed","HostileFilename","UnlistedAttachment","ForwardedMessage","ForwardedMessageOpen"];export{h as DownloadFailed,p as Downloading,g as ForwardedMessage,w as ForwardedMessageOpen,u as HostileFilename,k as OneAttachment,j as SeveralAttachments,f as UnlistedAttachment,pe as __namedExportsOrder,me as default};
