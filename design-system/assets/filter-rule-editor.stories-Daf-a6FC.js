import{j as e,r as f}from"./iframe-wrmODriB.js";import{p as ze,m as Ue,c as He,C as ye,A as Ge,a as Pe,b as Je,d as Se,e as S,f as i,g as Ke,h as Qe,i as we,j as he,k as Xe}from"./filter-clause-chip-BM-WEvO1.js";import{c as Ze}from"./cn-9uPUWyqs.js";import{L as Te}from"./loader-circle-ml-O-Y8j.js";import{T as er}from"./triangle-alert-_kawEMNS.js";import{f as rr}from"./folder-tree-DSOoVelb.js";import{F as ar}from"./folder-tree-picker-B1cP0pxD.js";import{L as tr}from"./label-chip-Db1DwYpC.js";import{B as k}from"./button-C3pL_-zL.js";import{a as nr,F as sr}from"./field-DB9wt-GR.js";import{I as xe}from"./input-Dl-F1azk.js";import{S as or,a as ir,b as lr,c as dr,d as cr}from"./select-BBsSm92K.js";import{T as Ne,a as Ee,b as ke}from"./tabs-BNP20Mnr.js";import"./preload-helper-PPVm8Dsz.js";import"./suggest-combobox-CNrN0Cyl.js";import"./combobox-DGLRCbjD.js";import"./input-group-CIyk-sU2.js";import"./index-BFE4cMjq.js";import"./check-C2zXITCu.js";import"./createLucideIcon-r-G-k1tZ.js";import"./chevron-down-i4Ub_Zzh.js";import"./x-ceSAjDBL.js";import"./formatErrorMessage-ChoxhDD1.js";import"./useControlled-DINU6rKk.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./ItemIndicator-e1XpbtlZ.js";import"./reason-parts-_Kal8T7D.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./serializeValue-B8e3iXO-.js";import"./getHighlightReason-5KoF8IGt.js";import"./useLabelableId-DZG7i3L4.js";import"./useOpenInteractionType-CBpKvQii.js";import"./useValueChanged-BhDj7db-.js";import"./scrollable-Dj0svvp-.js";import"./DirectionContext-CdUgSuM5.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./useScrollLock-Cejt4QBI.js";import"./inertValue-BmLeUZ14.js";import"./usePositioner-CW6GjuD9.js";import"./CompositeList-CNNy3XjV.js";import"./plus-BQReLriB.js";import"./folder-tree-focus-BLWHdoRW.js";import"./folder-row-BvYSkhfe.js";import"./chevron-right-CpQ_qf9R.js";import"./folder-Cvz8xxn1.js";import"./circle-alert-BJYr61ie.js";import"./new-folder-action-BRlfjv3i.js";import"./new-folder-form-ClFlmwaQ.js";import"./search-OmYpbYrp.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BQFo9QPS.js";import"./chevron-up-KJemHYrQ.js";import"./isElementDisabled-CwHw_lZC.js";import"./scrollEdges-B1z1biza.js";import"./clamp-DyuOe9kr.js";import"./ToolbarRootContext-DT2Fq9n9.js";import"./composite-DDjo2qYd.js";import"./CompositeRoot-DN2Ab1P2.js";import"./useCompositeItem-DZwW_5ck.js";function L({preview:r}){const a=ze(r);if(r.status==="loading")return e.jsxs("p",{className:"flex items-center gap-2 text-xs text-muted-foreground","aria-live":"polite",children:[e.jsx(Te,{className:"size-3.5 animate-spin","aria-hidden":"true"}),a]});if(r.status==="error")return e.jsxs("p",{className:"flex items-center gap-2 text-xs text-destructive",role:"alert",children:[e.jsx(er,{className:"size-3.5 shrink-0","aria-hidden":"true"}),a]});const s=r.count===0;return e.jsxs("p",{className:Ze("flex items-center gap-2 text-xs",r.stale?"text-faint":s?"text-muted-foreground":"font-medium text-foreground"),"aria-live":"polite",children:[r.stale&&e.jsx(Te,{className:"size-3.5 animate-spin","aria-hidden":"true"}),a]})}L.__docgenInfo={description:'The live match count (RFC 038 D1). It never goes blank between counts: a\nclause change flips the last count to `stale` and says it is recounting\nrather than dropping to zero and reading as "nothing matches".',methods:[],displayName:"FilterPreviewCount",props:{preview:{required:!0,tsType:{name:"union",raw:`| { status: "loading" }
| { status: "ready"; count: number; stale?: boolean }
| { status: "error"; reason: string }`,elements:[{name:"signature",type:"object",raw:'{ status: "loading" }',signature:{properties:[{key:"status",value:{name:"literal",value:'"loading"',required:!0}}]}},{name:"signature",type:"object",raw:'{ status: "ready"; count: number; stale?: boolean }',signature:{properties:[{key:"status",value:{name:"literal",value:'"ready"',required:!0}},{key:"count",value:{name:"number",required:!0}},{key:"stale",value:{name:"boolean",required:!1}}]}},{name:"signature",type:"object",raw:'{ status: "error"; reason: string }',signature:{properties:[{key:"status",value:{name:"literal",value:'"error"',required:!0}},{key:"reason",value:{name:"string",required:!0}}]}}]},description:""}}};const mr=[{value:"all",label:Se("all")},{value:"any",label:Se("any")}],Le=[{value:"once",label:"Just once"},{value:"standing",label:"Keep doing this"},{value:"until",label:"Until a date"}],De="__filter_create_label__";function ur({folders:r,value:a,delimiter:s="/",onChangeMove:p,onCreateFolder:g}){const[x,C]=f.useState(!1),[h,c]=f.useState(),[F,v]=f.useState([]),b=f.useMemo(()=>{const y=new Set(r.map(w=>w.id));return[...r,...F.filter(w=>!y.has(w.id))]},[r,F]),T=f.useMemo(()=>{if(g)return async(y,w,E)=>{const o=await g(y,w,E);return v(u=>u.some(R=>R.id===o.id)?u:[...u,o]),o}},[g]),n=b.find(y=>y.id===a),t=b.find(y=>y.id===h),m=y=>{const w=rr(y.path,s);return w.map((E,o)=>{const u=w.slice(0,o+1).join(s);return b.find(R=>R.path===u)?.label??E}).join(" / ")},N=()=>{C(!1),c(void 0)};return x?e.jsxs("div",{className:"space-y-2",children:[e.jsx("div",{className:"flex h-72 min-h-0 overflow-hidden rounded-md border border-border bg-card",children:e.jsx(ar,{folders:b,selectedId:h,delimiter:s,onSelect:c,onCreateFolder:T,onCancel:N,labels:{createPending:"Waiting for the mail server to confirm the folder…"}})}),t?e.jsx(k,{onClick:()=>{p?.(t.id),N()},className:"w-full",children:e.jsx("span",{className:"truncate",children:`Move matches to ${m(t)}`})}):e.jsx("p",{className:"text-xs text-faint",children:"Tap a folder to open it, or make a new one where you want it."}),e.jsx(k,{variant:"ghost",size:"sm",onClick:N,className:"w-full",children:"Cancel"})]}):e.jsxs("div",{className:"rounded-md border border-border bg-muted p-3",children:[e.jsx("p",{className:"text-dense font-medium text-foreground",children:n?m(n):"No folder yet"}),e.jsxs("div",{className:"mt-1 flex flex-wrap items-center gap-3",children:[e.jsx(k,{variant:"ghost",size:"sm",className:"px-0",onClick:()=>{c(a),C(!0)},children:"Choose a folder"}),n&&e.jsx(k,{variant:"ghost",size:"sm",className:"px-0",onClick:()=>p?.(""),children:"Don't move matches"})]})]})}function pr({labels:r,value:a,onChangeLabel:s,onCreateLabel:p}){const[g,x]=f.useState(!1),[C,h]=f.useState(""),[c,F]=f.useState(!1),[v,b]=f.useState(),[T,n]=f.useState([]),t=f.useMemo(()=>{const o=new Set(r.map(u=>u.id));return[...r,...T.filter(u=>!o.has(u.id))]},[r,T]),m=t.find(o=>o.id===a),N=[{value:"",label:"No label"},...t.map(o=>({value:o.id,label:o.name})),...p?[{value:De,label:"＋ New label…"}]:[]],y=o=>{if(o===De){b(void 0),x(!0);return}s?.(o)},w=()=>{if(!p)return;const o=C.trim();o!==""&&(F(!0),b(void 0),p(o).then(u=>{n(R=>R.some(ve=>ve.id===u.id)?R:[...R,u]),s?.(u.id),x(!1),h(""),F(!1)}).catch(u=>{b(u instanceof Error?u.message:"Couldn't create that label. Please try again."),F(!1)}))},E=()=>{x(!1),h(""),b(void 0)};return e.jsxs("div",{className:"space-y-2",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(or,{items:N,value:a,onValueChange:o=>o!==null&&y(o),children:[e.jsx(ir,{"aria-label":"Label to apply",className:"flex-1",children:e.jsx(lr,{})}),e.jsx(dr,{children:N.map(o=>e.jsx(cr,{value:o.value,children:o.label},o.value))})]}),m&&e.jsx(tr,{label:{...m,labelId:m.id}})]}),g&&e.jsxs("div",{className:"space-y-2 rounded-md border border-border bg-muted p-2",children:[e.jsx(xe,{value:C,onChange:o=>h(o.target.value),placeholder:"Label name","aria-label":"New label name",disabled:c,autoFocus:!0,onKeyDown:o=>{o.key==="Enter"&&(o.preventDefault(),w()),o.key==="Escape"&&(o.preventDefault(),E())}}),v&&e.jsx("p",{className:"text-xs text-destructive",role:"alert",children:v}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx(k,{size:"sm",onClick:w,disabled:c||C.trim()==="",children:c?"Creating…":"Create label"}),e.jsx(k,{variant:"ghost",size:"sm",onClick:E,disabled:c,children:"Cancel"})]})]})]})}function Fe({rule:r,folders:a,delimiter:s,labels:p=[],preview:g,clauseFields:x,persisted:C=!1,clauseEdit:h,onStartAddClause:c,onStartEditClause:F,onRemoveClause:v,onChangeDraftField:b,onChangeDraftValue:T,onSubmitClause:n,onCancelClause:t,onChangeMatchOperator:m,onChangeMove:N,onCreateFolder:y,onChangeLabel:w,onCreateLabel:E,onChangeScope:o,onChangeName:u,onChangeUntil:R,onCommit:ve,onCancel:_e}){const Re=f.useId(),We=r.clauses.length>=2,Ve=Ue(r.matchOperator),be=He(r,g),$e=r.scope==="standing"||r.scope==="until",Be=C?Le.filter(d=>d.value!=="once"):Le;return e.jsxs("div",{className:"flex min-h-0 flex-col",children:[e.jsxs("div",{className:"min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4",children:[e.jsxs("section",{className:"space-y-3",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-1.5",children:[r.clauses.map((d,Ye)=>e.jsxs(f.Fragment,{children:[Ye>0&&e.jsx("span",{className:"text-xs font-medium uppercase text-faint",children:Ve}),e.jsx(ye,{clause:d,onEdit:()=>F?.(d.id),onRemove:()=>v?.(d.id)})]},d.id)),!h&&e.jsx(Ge,{label:"Add clause",onClick:c})]}),h&&e.jsx(Pe,{draft:h.draft,mode:h.mode,fields:x,onChangeField:b,onChangeValue:T,onSubmit:n,onCancel:t}),We&&e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"text-xs text-muted-foreground",children:"Match"}),e.jsx(Ne,{value:r.matchOperator,onValueChange:d=>m?.(d),children:e.jsx(Ee,{"aria-label":"Match operator",children:mr.map(d=>e.jsx(ke,{value:d.value,children:d.label},d.value))})})]})]}),e.jsxs("section",{className:"space-y-2",children:[e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"Move matches to"}),e.jsx(ur,{folders:a,value:r.moveMailboxId,delimiter:s,onChangeMove:N,onCreateFolder:y})]}),e.jsxs("section",{className:"space-y-2",children:[e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"Apply a label"}),e.jsx(pr,{labels:p,value:r.labelId??"",onChangeLabel:w,onCreateLabel:E})]}),e.jsxs("section",{className:"space-y-2",children:[e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"How long"}),e.jsx(Ne,{value:r.scope,onValueChange:d=>o?.(d),children:e.jsx(Ee,{"aria-label":"Rule scope",children:Be.map(d=>e.jsx(ke,{value:d.value,children:d.label},d.value))})}),$e&&e.jsx(xe,{value:r.name??"",onChange:d=>u?.(d.target.value),placeholder:"Name this rule (e.g. Receipts)","aria-label":"Rule name"}),r.scope==="until"&&e.jsxs(nr,{orientation:"horizontal",children:[e.jsx(sr,{htmlFor:Re,className:"flex-none",children:"Until"}),e.jsx(xe,{id:Re,type:"date",value:r.until??"",onChange:d=>R?.(d.target.value),className:"flex-1"})]})]}),e.jsx("div",{className:"border-t border-border pt-3",children:e.jsx(L,{preview:g})})]}),e.jsxs("div",{className:"space-y-2 border-t border-border px-5 py-3",children:[be&&e.jsx("p",{className:"text-xs text-faint",role:"status",children:be}),e.jsx(k,{onClick:ve,disabled:be!==void 0,className:"w-full",children:Je(r.scope)}),e.jsx(k,{variant:"ghost",onClick:_e,className:"w-full",children:"Not now"})]})]})}Fe.__docgenInfo={description:"",methods:[],displayName:"FilterRuleEditor",props:{rule:{required:!0,tsType:{name:"FilterRule"},description:""},folders:{required:!0,tsType:{name:"unknown"},description:"Destinations as the app has them — labelled, and pathed by the provider."},delimiter:{required:!1,tsType:{name:"string"},description:"The provider's hierarchy separator, which the destination tree nests on."},labels:{required:!1,tsType:{name:"Array",elements:[{name:"LabelOption"}],raw:"LabelOption[]"},description:"The account's labels the apply-label action can target (issue #26).",defaultValue:{value:"[]",computed:!1}},preview:{required:!0,tsType:{name:"union",raw:`| { status: "loading" }
| { status: "ready"; count: number; stale?: boolean }
| { status: "error"; reason: string }`,elements:[{name:"signature",type:"object",raw:'{ status: "loading" }',signature:{properties:[{key:"status",value:{name:"literal",value:'"loading"',required:!0}}]}},{name:"signature",type:"object",raw:'{ status: "ready"; count: number; stale?: boolean }',signature:{properties:[{key:"status",value:{name:"literal",value:'"ready"',required:!0}},{key:"count",value:{name:"number",required:!0}},{key:"stale",value:{name:"boolean",required:!1}}]}},{name:"signature",type:"object",raw:'{ status: "error"; reason: string }',signature:{properties:[{key:"status",value:{name:"literal",value:'"error"',required:!0}},{key:"reason",value:{name:"string",required:!0}}]}}]},description:""},clauseFields:{required:!1,tsType:{name:"Array",elements:[{name:"union",raw:`| "From"
| "Subject"
| "HasWords"
| "ListId"
| "FromDomain"`,elements:[{name:"literal",value:'"From"'},{name:"literal",value:'"Subject"'},{name:"literal",value:'"HasWords"'},{name:"literal",value:'"ListId"'},{name:"literal",value:'"FromDomain"'}]}],raw:"ClauseField[]"},description:`The clause fields the add/edit picker offers, in menu order. Defaults to the
whole vocabulary; a consumer narrows it to the fields its deployment can
match, so the editor never offers a clause the backend cannot evaluate.`},persisted:{required:!1,tsType:{name:"boolean"},description:`The rule is an existing, persisted filter (reader #266). "Just once" is
meaningless for it, so the scope toggle drops that option; scope and
expiry otherwise stay editable.`,defaultValue:{value:"false",computed:!1}},clauseEdit:{required:!1,tsType:{name:"ClauseEditState"},description:"The inline clause form, when adding or editing a clause."},onStartAddClause:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onStartEditClause:{required:!1,tsType:{name:"signature",type:"function",raw:"(clauseId: string) => void",signature:{arguments:[{type:{name:"string"},name:"clauseId"}],return:{name:"void"}}},description:""},onRemoveClause:{required:!1,tsType:{name:"signature",type:"function",raw:"(clauseId: string) => void",signature:{arguments:[{type:{name:"string"},name:"clauseId"}],return:{name:"void"}}},description:""},onChangeDraftField:{required:!1,tsType:{name:"signature",type:"function",raw:"(field: ClauseField) => void",signature:{arguments:[{type:{name:"union",raw:`| "From"
| "Subject"
| "HasWords"
| "ListId"
| "FromDomain"`,elements:[{name:"literal",value:'"From"'},{name:"literal",value:'"Subject"'},{name:"literal",value:'"HasWords"'},{name:"literal",value:'"ListId"'},{name:"literal",value:'"FromDomain"'}]},name:"field"}],return:{name:"void"}}},description:""},onChangeDraftValue:{required:!1,tsType:{name:"signature",type:"function",raw:"(value: string) => void",signature:{arguments:[{type:{name:"string"},name:"value"}],return:{name:"void"}}},description:""},onSubmitClause:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onCancelClause:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onChangeMatchOperator:{required:!1,tsType:{name:"signature",type:"function",raw:"(operator: MatchOperator) => void",signature:{arguments:[{type:{name:"union",raw:'"all" | "any"',elements:[{name:"literal",value:'"all"'},{name:"literal",value:'"any"'}]},name:"operator"}],return:{name:"void"}}},description:""},onChangeMove:{required:!1,tsType:{name:"signature",type:"function",raw:"(mailboxId: string) => void",signature:{arguments:[{type:{name:"string"},name:"mailboxId"}],return:{name:"void"}}},description:""},onCreateFolder:{required:!1,tsType:{name:"signature",type:"function",raw:`(
	name: string,
	parentPath: string,
	signal?: AbortSignal,
) => Promise<FolderTreeNode>`,signature:{arguments:[{type:{name:"string"},name:"name"},{type:{name:"string"},name:"parentPath"},{type:{name:"AbortSignal"},name:"signal"}],return:{name:"Promise",elements:[{name:"FolderTreeNode"}],raw:"Promise<FolderTreeNode>"}}},description:`Create a new destination folder from within the editor, inside the folder
the tree is looking at. Creating a folder is an IMAP mutation, so this
resolves only once the mail server confirms it
(docs/architecture/imap-mutations.md); the picker holds the wait, states a
failure where it happened, and aborts the signal on unmount or cancel, so
the editor can never commit a filter against a folder that does not exist.
Absent renders no create affordance.`},onChangeLabel:{required:!1,tsType:{name:"signature",type:"function",raw:"(labelId: string) => void",signature:{arguments:[{type:{name:"string"},name:"labelId"}],return:{name:"void"}}},description:""},onCreateLabel:{required:!1,tsType:{name:"signature",type:"function",raw:"(name: string) => Promise<LabelOption>",signature:{arguments:[{type:{name:"string"},name:"name"}],return:{name:"Promise",elements:[{name:"LabelOption"}],raw:"Promise<LabelOption>"}}},description:`Create a new label from within the editor (issue #26). Given a label
name, resolves to the created label once the backend has saved it. When
absent, the "New label…" option is not offered.`},onChangeScope:{required:!1,tsType:{name:"signature",type:"function",raw:"(scope: RuleScope) => void",signature:{arguments:[{type:{name:"union",raw:'"once" | "standing" | "until"',elements:[{name:"literal",value:'"once"'},{name:"literal",value:'"standing"'},{name:"literal",value:'"until"'}]},name:"scope"}],return:{name:"void"}}},description:""},onChangeName:{required:!1,tsType:{name:"signature",type:"function",raw:"(name: string) => void",signature:{arguments:[{type:{name:"string"},name:"name"}],return:{name:"void"}}},description:""},onChangeUntil:{required:!1,tsType:{name:"signature",type:"function",raw:"(date: string) => void",signature:{arguments:[{type:{name:"string"},name:"date"}],return:{name:"void"}}},description:""},onCommit:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},onCancel:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""}}};const{expect:hr,userEvent:fr,within:gr}=__STORYBOOK_MODULE_TEST__,Oa={title:"Design System/Filters/FilterRuleEditor",component:Fe,parameters:{layout:"padded"},decorators:[r=>e.jsx("div",{className:"mx-auto max-w-md rounded-xl border border-border bg-card",children:e.jsx(r,{})})]},j=(r,a)=>({status:"ready",count:r,stale:a});function l({initialRule:r,labels:a=he,initialClauseEdit:s,folders:p=S,delimiter:g,onCreateFolder:x,onCreateLabel:C}){const[h,c]=f.useState(r),[F,v]=f.useState(s),b=f.useMemo(()=>j(h.clauses.length*23),[h]),T={onStartAddClause:()=>v({mode:"add",draft:{field:"From",value:""}}),onStartEditClause:n=>{const t=h.clauses.find(m=>m.id===n);t&&v({mode:"edit",clauseId:n,draft:{field:t.field,value:t.value}})},onRemoveClause:n=>{c(t=>({...t,clauses:t.clauses.filter(m=>m.id!==n)}))},onChangeDraftField:n=>v(t=>t&&{...t,draft:{...t.draft,field:n}}),onChangeDraftValue:n=>v(t=>t&&{...t,draft:{...t.draft,value:n}}),onSubmitClause:()=>{v(n=>{n&&c(t=>{if(n.mode==="add"){const m={id:`c-${Date.now()}`,field:n.draft.field,value:n.draft.value};return{...t,clauses:[...t.clauses,m]}}return{...t,clauses:t.clauses.map(m=>m.id===n.clauseId?{...m,field:n.draft.field,value:n.draft.value}:m)}})})},onCancelClause:()=>v(void 0),onChangeMatchOperator:n=>{c(t=>({...t,matchOperator:n}))},onChangeMove:n=>c(t=>({...t,moveMailboxId:n||void 0})),onChangeLabel:n=>c(t=>({...t,labelId:n||void 0})),onChangeScope:n=>c(t=>({...t,scope:n})),onChangeName:n=>c(t=>({...t,name:n})),onChangeUntil:n=>c(t=>({...t,until:n}))};return e.jsx(Fe,{rule:h,folders:p,delimiter:g,labels:a,preview:b,clauseEdit:F,onCreateFolder:x,onCreateLabel:C,onCommit:()=>{},onCancel:()=>{},...T})}const I={render:()=>e.jsx(l,{initialRule:i})},P={render:()=>e.jsx(l,{initialRule:{...we,clauses:we.clauses.slice(0,1),scope:"once",name:""}})},q={render:()=>e.jsx(l,{initialRule:Xe})},O={render:()=>e.jsx(l,{initialRule:i,initialClauseEdit:{mode:"add",draft:{field:"From",value:""}}})},M={render:()=>e.jsx(l,{initialRule:i,initialClauseEdit:{mode:"add",draft:{field:"FromDomain",value:""}}})},_={render:()=>e.jsx(l,{initialRule:i,initialClauseEdit:{mode:"add",draft:{field:"From",value:"someone@nowhere.test"}}})},W={render:()=>e.jsx(l,{initialRule:i,initialClauseEdit:{mode:"add",draft:{field:"Subject",value:"receipt"}}}),play:async({canvasElement:r})=>{const a=gr(r).getByRole("combobox",{name:"Clause value"});await fr.type(a,"s{ArrowDown}{Enter}"),await hr(a).not.toBeInTheDocument()}},D=()=>new Promise(r=>setTimeout(r,60)),fe=(r,a)=>{const s=Array.from(r.querySelectorAll("button")).find(p=>p.textContent?.trim()===a);if(!s)throw new Error(`no button reading "${a}"`);s.click()},Ce=(r,a)=>{const s=r.querySelector(`[aria-label="${a}"]`);if(!s)throw new Error(`no control labelled "${a}"`);s.click()},vr=(r,a)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set?.call(r,a),r.dispatchEvent(new Event("input",{bubbles:!0}))},qe=(r,a)=>{const p=Array.from(r.querySelectorAll("label")).find(x=>x.textContent?.trim()==="Folder name")?.getAttribute("for"),g=p?r.querySelector(`input[id="${p}"]`):null;if(!g)throw new Error("the folder name field is not on screen");vr(g,a)},ge=async r=>{fe(r,"Choose a folder"),await D()},A=async(r,a)=>{const s=r.querySelector(`[aria-label="Move to ${a}"]`);if(!s)throw new Error(`no control labelled "Move to ${a}"`);s.getAttribute("aria-expanded")!=="true"&&s.click(),await D()};async function pe(r,a,s){await ge(r),s?(await A(r,"Inbox"),await A(r,s),Ce(r,`New folder inside ${s}`)):Ce(r,"New folder"),await D(),qe(r,a),await D(),fe(r,"Create folder")}let Ae=0;const je=(r,a)=>new Promise(s=>{Ae+=1,setTimeout(()=>s({id:`mbx-new-${Ae}`,label:r,path:a?`${a}/${r}`:r}),400)}),V={name:"Destination — browse the folder tree",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:je}),play:async({canvasElement:r})=>{await ge(r)}},$={name:"Destination — a nested folder and its same-named sibling",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:je}),play:async({canvasElement:r})=>{await ge(r),await A(r,"Inbox"),await A(r,"Travel")}},br=[{id:"mbx-inbox",label:"Inbox",path:"INBOX"},{id:"mbx-archive",label:"Archive",path:"Archive"},{id:"mbx-work",label:"Work",path:"Work"},{id:"mbx-workshop",label:"Workshop",path:"Workshop"}],B={name:"Destination — a flat namespace (server reports no delimiter)",render:()=>e.jsx(l,{initialRule:{...i,moveMailboxId:"mbx-work"},folders:br,delimiter:""})},Y={name:"New folder — inside the folder you opened",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:je}),play:async({canvasElement:r})=>{await ge(r),await A(r,"Inbox"),await A(r,"Travel"),Ce(r,"New folder inside Travel"),await D(),qe(r,"Car hire")}},Oe="The folder was created but the mail server hasn't confirmed it yet, so nothing was attached to it. It's in your folder list — try again in a moment.",yr=()=>new Promise(()=>{}),Me=r=>()=>Promise.reject(new Error(r)),wr=()=>{let r=0;return(a,s)=>(r+=1,r===1?Promise.reject(new Error(Oe)):Promise.resolve({id:"mbx-created",label:a,path:s?`${s}/${a}`:a}))},xr=(r,a,s)=>new Promise((p,g)=>{s?.addEventListener("abort",()=>g(new DOMException("Aborted","AbortError")))}),z={name:"New folder — creating (waiting for the server)",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:yr}),play:async({canvasElement:r})=>{await pe(r,"Receipts")}},U={name:"New folder — create failed (retry / cancel)",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:Me("The folder couldn't be created on the mail server. Please try again.")}),play:async({canvasElement:r})=>{await pe(r,"Receipts")}},H={name:"New folder — create timed out (retry / cancel)",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:Me(Oe)}),play:async({canvasElement:r})=>{await pe(r,"Receipts")}},G={name:"New folder — retry resumes and succeeds",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:wr()}),play:async({canvasElement:r})=>{await pe(r,"Receipts","Travel"),await D(),fe(r,"Create folder")}},J={name:"New folder — cancel aborts the wait",render:()=>e.jsx(l,{initialRule:i,onCreateFolder:xr}),play:async({canvasElement:r})=>{await pe(r,"Receipts"),await D(),fe(r,"Cancel")}},K={render:()=>e.jsx(l,{initialRule:i,labels:[]})},Q={render:()=>e.jsx(l,{initialRule:{...i,labelId:"lbl-receipts"}})},X={render:()=>e.jsx(l,{initialRule:i,labels:Array.from({length:20},(r,a)=>({id:`lbl-${a}`,name:`Label ${a+1}`,color:he[a%he.length].color}))})},Z={render:()=>e.jsx(l,{initialRule:{...i,labelId:"lbl-long"},labels:[{id:"lbl-long",name:"Quarterly compliance filings that need a second look",color:"Purple"},...he]})};let Ie=0;const Cr=r=>new Promise(a=>{Ie+=1,setTimeout(()=>a({id:`lbl-new-${Ie}`,name:r,color:"Default"}),400)}),ee={render:()=>e.jsx(l,{initialRule:i,onCreateLabel:Cr})},Fr=()=>new Promise((r,a)=>{setTimeout(()=>a(new Error("That name is already taken.")),400)}),re={render:()=>e.jsx(l,{initialRule:i,onCreateLabel:Fr})},ae={render:()=>e.jsx(l,{initialRule:Ke})},te={args:{rule:{clauses:[{id:"c1",field:"Subject",value:"receipt"}],matchOperator:"all",moveMailboxId:"mbx-receipts",scope:"once"},folders:S,preview:j(12)}},ne={args:{rule:i,folders:S,preview:j(47)}},se={args:{rule:{...i,scope:"until",until:"2026-09-01",name:"Conference"},folders:S,preview:j(31)}},oe={render:()=>e.jsx(l,{initialRule:we})},ie={args:{rule:{...i,scope:"until",until:"2027-09-01",name:"Conference"},folders:S,preview:j(31),persisted:!0}},le={args:{rule:{clauses:[],matchOperator:"all",scope:"once"},folders:S,preview:j(0)}},de={args:{rule:i,folders:S,preview:{status:"loading"}}},ce={args:{rule:i,folders:S,preview:j(47,!0)}},me={args:{rule:i,folders:S,preview:{status:"error",reason:"Couldn't reach the server to count."}}},ue={render:()=>{const r=["From","Subject","HasWords","ListId","FromDomain"];return e.jsxs("div",{className:"space-y-4 p-4",children:[e.jsx("div",{className:"flex flex-wrap gap-2",children:r.map(a=>e.jsx(ye,{clause:{id:a,field:a,value:Qe(a)},onEdit:()=>{},onRemove:()=>{}},a))}),e.jsx("div",{className:"flex flex-wrap gap-2",children:e.jsx(ye,{clause:{id:"d",field:"From",value:"receipts@stripe.com",derived:!0},onEdit:()=>{},onRemove:()=>{}})}),e.jsx(Pe,{draft:{field:"ListId",value:"python-dev.python.org"},mode:"edit",onChangeField:()=>{},onChangeValue:()=>{},onSubmit:()=>{},onCancel:()=>{}}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(L,{preview:{status:"loading"}}),e.jsx(L,{preview:j(0)}),e.jsx(L,{preview:j(412)}),e.jsx(L,{preview:j(47,!0)}),e.jsx(L,{preview:{status:"error",reason:"Couldn't count."}})]})]})}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} />
}`,...I.parameters?.docs?.source},description:{story:"The full editor, interactive — the shape ticket B and the app consume.",...I.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={{
    ...demoSenderFallbackRule,
    clauses: demoSenderFallbackRule.clauses.slice(0, 1),
    scope: "once",
    name: ""
  }} />
}`,...P.parameters?.docs?.source},description:{story:"One sender behind the whole selection — a single `From` chip, editable like any other.",...P.parameters?.docs?.description}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoSubjectPrefillRule} />
}`,...q.parameters?.docs?.source},description:{story:`When the senders differ, the prefill falls back to the part the selected
subjects share, so the rule still starts somewhere useful.`,...q.parameters?.docs?.description}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "From",
      value: ""
    }
  }} />
}`,...O.parameters?.docs?.source},description:{story:`Adding a \`From\` clause, with the value field offering what it knows: the
senders of the messages that were selected lead the list — marked "selected",
and there before a key is pressed — followed by other known addresses. Typing
narrows it; anything typed still stands, match or no match.`,...O.parameters?.docs?.description}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "FromDomain",
      value: ""
    }
  }} />
}`,...M.parameters?.docs?.source},description:{story:"The same field on a `Domain` clause: the addresses collapse to registrable\ndomains, so the value offered is exactly the string the matcher compares.",...M.parameters?.docs?.description}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "From",
      value: "someone@nowhere.test"
    }
  }} />
}`,..._.parameters?.docs?.source},description:{story:`Typing something no known sender matches. The list simply goes away — no
empty panel, no warning, no block on the value. A clause for an address that
has not written yet is a legitimate rule.`,..._.parameters?.docs?.description}}};W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "Subject",
      value: "receipt"
    }
  }} />,
  play: async ({
    canvasElement
  }) => {
    const input = within(canvasElement).getByRole("combobox", {
      name: "Clause value"
    });
    await userEvent.type(input, "s{ArrowDown}{Enter}");
    await expect(input).not.toBeInTheDocument();
  }
}`,...W.parameters?.docs?.source},description:{story:"A free-text field is left alone: `Subject` has nothing to draw suggestions\nfrom, so it stays the plain box it was.",...W.parameters?.docs?.description}}};V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "Destination — browse the folder tree",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={mockCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await openDestinationTree(canvasElement);
  }
}`,...V.parameters?.docs?.source},description:{story:`The destination is chosen from the same browsable tree every other picker
uses: open a folder to see what is inside it, filter to narrow, and make a
new one where you are looking.`,...V.parameters?.docs?.description}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  name: "Destination — a nested folder and its same-named sibling",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={mockCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await openDestinationTree(canvasElement);
    await openFolder(canvasElement, "Inbox");
    await openFolder(canvasElement, "Travel");
  }
}`,...$.parameters?.docs?.source},description:{story:`Two folders named Receipts, one at the top level and one inside Travel. The
tree tells them apart by where they sit; a list of leaf names could not.`,...$.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "Destination — a flat namespace (server reports no delimiter)",
  render: () => <LiveEditor initialRule={{
    ...demoRule,
    moveMailboxId: "mbx-work"
  }} folders={flatFolders} delimiter="" />
}`,...B.parameters?.docs?.source},description:{story:"A flat namespace, where the chosen destination reads as its whole path —\n`Work`, not one segment per character.",...B.parameters?.docs?.description}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "New folder — inside the folder you opened",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={mockCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await openDestinationTree(canvasElement);
    await openFolder(canvasElement, "Inbox");
    await openFolder(canvasElement, "Travel");
    clickAriaLabel(canvasElement, "New folder inside Travel");
    await tick();
    typeFolderName(canvasElement, "Car hire");
  }
}`,...Y.parameters?.docs?.source},description:{story:"A new folder is made inside the folder the tree is looking at, so a filter can\npoint at `Travel/Car hire` without leaving the editor.",...Y.parameters?.docs?.description}}};z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "New folder — creating (waiting for the server)",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={neverResolvesCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
  }
}`,...z.parameters?.docs?.source},description:{story:`The folder is a dependent write for the filter, so creating it waits for the
mail server to confirm the folder before it can be picked as the destination.
The wait is held in the form, which refuses a second submit while it runs.`,...z.parameters?.docs?.description}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "New folder — create failed (retry / cancel)",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={rejectingCreateFolder("The folder couldn't be created on the mail server. Please try again.")} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
  }
}`,...U.parameters?.docs?.source},description:{story:`The folder create failed on the mail server. The rule is not committed against
a folder that does not exist: the error is surfaced inline with the create form
still open, so the create can be retried or cancelled.`,...U.parameters?.docs?.description}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "New folder — create timed out (retry / cancel)",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={rejectingCreateFolder(TIMEOUT_MESSAGE)} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
  }
}`,...H.parameters?.docs?.source},description:{story:`The folder create was never confirmed within the wait bound. Distinct from a
hard failure — the message names the timeout — and, like a failure, leaves no
folder selected, so no filter is written against it.`,...H.parameters?.docs?.description}}};G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "New folder — retry resumes and succeeds",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={failThenSucceedCreateFolder()} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts", "Travel");
    await tick();
    clickText(canvasElement, "Create folder");
  }
}`,...G.parameters?.docs?.source},description:{story:`Retry is a resume: the first attempt times out (the folder was made but not yet
confirmed), and pressing "Create folder" again with the same name resolves —
the hook re-waits on the folder it already made rather than re-creating it, so
the retry the failure message points at actually works.`,...G.parameters?.docs?.description}}};J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "New folder — cancel aborts the wait",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={abortAwareCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
    await tick();
    clickText(canvasElement, "Cancel");
  }
}`,...J.parameters?.docs?.source},description:{story:`Cancelling while the create is in flight aborts the wait: the create promise
rejects with an AbortError the form swallows, so no destination binds after
the user backed out — the form just closes.`,...J.parameters?.docs?.description}}};K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} labels={[]} />
}`,...K.parameters?.docs?.source},description:{story:'No labels exist yet in the account — the select offers only "No label".',...K.parameters?.docs?.description}}};Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={{
    ...demoRule,
    labelId: "lbl-receipts"
  }} />
}`,...Q.parameters?.docs?.source},description:{story:"A rule that already applies a label — the chip renders next to the select.",...Q.parameters?.docs?.description}}};X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} labels={Array.from({
    length: 20
  }, (_, i) => ({
    id: \`lbl-\${i}\`,
    name: \`Label \${i + 1}\`,
    color: demoLabels[i % demoLabels.length].color
  }))} />
}`,...X.parameters?.docs?.source},description:{story:"Many labels in the account — the select scrolls rather than the layout growing.",...X.parameters?.docs?.description}}};Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={{
    ...demoRule,
    labelId: "lbl-long"
  }} labels={[{
    id: "lbl-long",
    name: "Quarterly compliance filings that need a second look",
    color: "Purple"
  }, ...demoLabels]} />
}`,...Z.parameters?.docs?.source},description:{story:"A long label name truncates in the chip rather than overflowing the row.",...Z.parameters?.docs?.description}}};ee.parameters={...ee.parameters,docs:{...ee.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} onCreateLabel={mockCreateLabel} />
}`,...ee.parameters?.docs?.source},description:{story:`The label select offers a "＋ New label…" option because \`onCreateLabel\` is
wired (issue #26). Choosing it reveals a name field; on resolve the label is
added to the select and picked as the action. Without the prop the option
never shows — the editor stays data-agnostic.`,...ee.parameters?.docs?.description}}};re.parameters={...re.parameters,docs:{...re.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} onCreateLabel={mockCreateLabelFailure} />
}`,...re.parameters?.docs?.source},description:{story:"Creating a label from the picker can fail — the field stays open with the reason.",...re.parameters?.docs?.description}}};ae.parameters={...ae.parameters,docs:{...ae.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoVocabularyRule} />
}`,...ae.parameters?.docs?.source},description:{story:'Literal clauses joined with "or", including the ticket-B ListId and FromDomain fields.',...ae.parameters?.docs?.description}}};te.parameters={...te.parameters,docs:{...te.parameters?.docs,source:{originalSource:`{
  args: {
    rule: {
      clauses: [{
        id: "c1",
        field: "Subject",
        value: "receipt"
      }],
      matchOperator: "all",
      moveMailboxId: "mbx-receipts",
      scope: "once"
    },
    folders: demoFolders,
    preview: READY(12)
  }
}`,...te.parameters?.docs?.source},description:{story:'A one-time rule — no name, the commit reads "Apply now".',...te.parameters?.docs?.description}}};ne.parameters={...ne.parameters,docs:{...ne.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: READY(47)
  }
}`,...ne.parameters?.docs?.source},description:{story:'Standing scope — the "keep doing this" rule.',...ne.parameters?.docs?.description}}};se.parameters={...se.parameters,docs:{...se.parameters?.docs,source:{originalSource:`{
  args: {
    rule: {
      ...demoRule,
      scope: "until",
      until: "2026-09-01",
      name: "Conference"
    },
    folders: demoFolders,
    preview: READY(31)
  }
}`,...se.parameters?.docs?.source},description:{story:"Timed scope — the name and a date the rule stops on.",...se.parameters?.docs?.description}}};oe.parameters={...oe.parameters,docs:{...oe.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoSenderFallbackRule} />
}`,...oe.parameters?.docs?.source},description:{story:`Clauses derived from the selection (#251) as chips: ordinary visible,
editable chips, not an invisible substitution.`,...oe.parameters?.docs?.description}}};ie.parameters={...ie.parameters,docs:{...ie.parameters?.docs,source:{originalSource:`{
  args: {
    rule: {
      ...demoRule,
      scope: "until",
      until: "2027-09-01",
      name: "Conference"
    },
    folders: demoFolders,
    preview: READY(31),
    persisted: true
  }
}`,...ie.parameters?.docs?.source},description:{story:`Editing a persisted filter (reader #266): scope and expiry stay live and
editable — a standing filter can move to "until a date" and back, or its date
can change. "Just once" drops out of the scope toggle since no saved filter
can hold it.`,...ie.parameters?.docs?.description}}};le.parameters={...le.parameters,docs:{...le.parameters?.docs,source:{originalSource:`{
  args: {
    rule: {
      clauses: [],
      matchOperator: "all",
      scope: "once"
    },
    folders: demoFolders,
    preview: READY(0)
  }
}`,...le.parameters?.docs?.source},description:{story:"Nothing to match yet — the commit says why it is blocked.",...le.parameters?.docs?.description}}};de.parameters={...de.parameters,docs:{...de.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: {
      status: "loading"
    }
  }
}`,...de.parameters?.docs?.source},description:{story:"The live count while it recomputes — the commit waits for it to settle.",...de.parameters?.docs?.description}}};ce.parameters={...ce.parameters,docs:{...ce.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: READY(47, true)
  }
}`,...ce.parameters?.docs?.source},description:{story:`The previewed set changed under the rule — recounting, never blank, and the
"Save rule" button is held disabled until the count that will be applied is
the count on screen (RFC 038's previewed-set-equals-applied-set contract).`,...ce.parameters?.docs?.description}}};me.parameters={...me.parameters,docs:{...me.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: {
      status: "error",
      reason: "Couldn't reach the server to count."
    }
  }
}`,...me.parameters?.docs?.source},description:{story:"The preview failed — the count region raises it, the editor stays usable.",...me.parameters?.docs?.description}}};ue.parameters={...ue.parameters,docs:{...ue.parameters?.docs,source:{originalSource:`{
  render: () => {
    const fields: ClauseField[] = ["From", "Subject", "HasWords", "ListId", "FromDomain"];
    return <div className="space-y-4 p-4">
                <div className="flex flex-wrap gap-2">
                    {fields.map(field => <ClauseChip key={field} clause={{
          id: field,
          field,
          value: clauseFieldLabel(field)
        }} onEdit={() => {}} onRemove={() => {}} />)}
                </div>
                <div className="flex flex-wrap gap-2">
                    <ClauseChip clause={{
          id: "d",
          field: "From",
          value: "receipts@stripe.com",
          derived: true
        }} onEdit={() => {}} onRemove={() => {}} />
                </div>
                <ClauseEditor draft={{
        field: "ListId",
        value: "python-dev.python.org"
      }} mode="edit" onChangeField={() => {}} onChangeValue={() => {}} onSubmit={() => {}} onCancel={() => {}} />
                <div className="space-y-2">
                    <FilterPreviewCount preview={{
          status: "loading"
        }} />
                    <FilterPreviewCount preview={READY(0)} />
                    <FilterPreviewCount preview={READY(412)} />
                    <FilterPreviewCount preview={READY(47, true)} />
                    <FilterPreviewCount preview={{
          status: "error",
          reason: "Couldn't count."
        }} />
                </div>
            </div>;
  }
}`,...ue.parameters?.docs?.source},description:{story:"Every clause chip in isolation, including the edit state.",...ue.parameters?.docs?.description}}};const Ma=["Interactive","MatchOnSenderProperty","MatchOnSubjectProperty","ClauseValueSuggestions","DomainClauseSuggestions","ClauseValueNoMatches","SubjectClauseStaysFreeText","DestinationTree","DestinationNestedFolders","DestinationFlatNamespace","NewFolderInsideAnother","NewFolderCreating","NewFolderCreateFailed","NewFolderCreateTimedOut","NewFolderCreateRetrySucceeds","NewFolderCreateCancelledMidWait","NoLabels","WithLabelSelected","ManyLabels","LongLabelNames","WithNewLabelOption","LabelCreateError","AnyOfTheseClauses","OneTimeMove","Standing","UntilADate","DerivedSenderChips","Persisted","BlockedEmpty","PreviewLoading","PreviewStale","PreviewError","ChipGallery"];export{ae as AnyOfTheseClauses,le as BlockedEmpty,ue as ChipGallery,_ as ClauseValueNoMatches,O as ClauseValueSuggestions,oe as DerivedSenderChips,B as DestinationFlatNamespace,$ as DestinationNestedFolders,V as DestinationTree,M as DomainClauseSuggestions,I as Interactive,re as LabelCreateError,Z as LongLabelNames,X as ManyLabels,P as MatchOnSenderProperty,q as MatchOnSubjectProperty,J as NewFolderCreateCancelledMidWait,U as NewFolderCreateFailed,G as NewFolderCreateRetrySucceeds,H as NewFolderCreateTimedOut,z as NewFolderCreating,Y as NewFolderInsideAnother,K as NoLabels,te as OneTimeMove,ie as Persisted,me as PreviewError,de as PreviewLoading,ce as PreviewStale,ne as Standing,W as SubjectClauseStaysFreeText,se as UntilADate,Q as WithLabelSelected,ee as WithNewLabelOption,Ma as __namedExportsOrder,Oa as default};
