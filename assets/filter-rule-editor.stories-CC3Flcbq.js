import{j as t,r as ae}from"./iframe-CupnK-LR.js";import{C as ie,a as be}from"./filter-clause-chip-DTMXn7Wd.js";import{F as ce,a as v}from"./filter-rule-editor-wBqZtthu.js";import{d as c,a as s,b as ye,c as ge,e as oe,f as Z,g as Ce}from"./filter-rule-Ytcs8fS-.js";import"./preload-helper-PPVm8Dsz.js";import"./plus-D9iBd2RS.js";import"./createLucideIcon-DFQQEYhr.js";import"./x-B7EjNfBT.js";import"./cn-9uPUWyqs.js";import"./suggest-combobox-BsxWuywc.js";import"./combobox-DLSHeyDg.js";import"./input-group-BMNfQXvW.js";import"./index-BFE4cMjq.js";import"./button-DpGhY1ZP.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./check-DbeHJhw9.js";import"./chevron-down-O21KVgeM.js";import"./useControlled-B6t5pF-q.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollable-CA3ZeeTv.js";import"./DirectionContext-ABOZY7Yp.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./select-DvjMC_9U.js";import"./chevron-up-BKWXEfJI.js";import"./isElementDisabled-CwHw_lZC.js";import"./scrollEdges-P7OyAcRq.js";import"./clamp-DyuOe9kr.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./folder-tree-lS__Eg2V.js";import"./loader-circle-CY2Txv76.js";import"./triangle-alert-DZtnsUo5.js";import"./folder-tree-picker-7qONSZFQ.js";import"./search-CoCkLMJ7.js";import"./folder-tree-focus-BmgZbGbv.js";import"./folder-row-DzScOWgz.js";import"./chevron-right-oASp2gMu.js";import"./circle-alert-CZCU8PJ6.js";import"./folder-C2xCYi2l.js";import"./new-folder-action-DneCtUOv.js";import"./new-folder-form-hsSgkSGe.js";import"./field-CuFZhxnI.js";import"./label-DSnGA6Fc.js";import"./label-chip-D8mFnXnb.js";import"./label-color-BDJ-ZUeE.js";import"./badge-BS4pm0_1.js";import"./tabs-CyBH9rsH.js";import"./useCompositeItem-B0qzefNb.js";const{expect:Re,userEvent:Fe,within:Ee}=__STORYBOOK_MODULE_TEST__,Qr={title:"Design System/Filters/FilterRuleEditor",component:ce,parameters:{layout:"padded"},decorators:[e=>t.jsx("div",{className:"mx-auto max-w-md rounded-xl border border-border bg-card",children:t.jsx(e,{})})]},l=(e,r)=>({status:"ready",count:e,stale:r});function n({initialRule:e,labels:r=Z,initialClauseEdit:i,folders:p=c,delimiter:h,onCreateFolder:te,onCreateLabel:he}){const[z,m]=ae.useState(e),[fe,f]=ae.useState(i),we=ae.useMemo(()=>l(z.clauses.length*23),[z]),ve={onStartAddClause:()=>f({mode:"add",draft:{field:"From",value:""}}),onStartEditClause:o=>{const a=z.clauses.find(d=>d.id===o);a&&f({mode:"edit",clauseId:o,draft:{field:a.field,value:a.value}})},onRemoveClause:o=>{m(a=>({...a,clauses:a.clauses.filter(d=>d.id!==o)}))},onChangeDraftField:o=>f(a=>a&&{...a,draft:{...a.draft,field:o}}),onChangeDraftValue:o=>f(a=>a&&{...a,draft:{...a.draft,value:o}}),onSubmitClause:()=>{f(o=>{o&&m(a=>{if(o.mode==="add"){const d={id:`c-${Date.now()}`,field:o.draft.field,value:o.draft.value};return{...a,clauses:[...a.clauses,d]}}return{...a,clauses:a.clauses.map(d=>d.id===o.clauseId?{...d,field:o.draft.field,value:o.draft.value}:d)}})})},onCancelClause:()=>f(void 0),onChangeMatchOperator:o=>{m(a=>({...a,matchOperator:o}))},onChangeMove:o=>m(a=>({...a,moveMailboxId:o||void 0})),onChangeLabel:o=>m(a=>({...a,labelId:o||void 0})),onChangeScope:o=>m(a=>({...a,scope:o})),onChangeName:o=>m(a=>({...a,name:o})),onChangeUntil:o=>m(a=>({...a,until:o}))};return t.jsx(ce,{rule:z,folders:p,delimiter:h,labels:r,preview:we,clauseEdit:fe,onCreateFolder:te,onCreateLabel:he,onCommit:()=>{},onCancel:()=>{},...ve})}const b={render:()=>t.jsx(n,{initialRule:s})},y={render:()=>t.jsx(n,{initialRule:{...oe,clauses:oe.clauses.slice(0,1),scope:"once",name:""}})},g={render:()=>t.jsx(n,{initialRule:Ce})},C={render:()=>t.jsx(n,{initialRule:s,initialClauseEdit:{mode:"add",draft:{field:"From",value:""}}})},R={render:()=>t.jsx(n,{initialRule:s,initialClauseEdit:{mode:"add",draft:{field:"FromDomain",value:""}}})},F={render:()=>t.jsx(n,{initialRule:s,initialClauseEdit:{mode:"add",draft:{field:"From",value:"someone@nowhere.test"}}})},E={render:()=>t.jsx(n,{initialRule:s,initialClauseEdit:{mode:"add",draft:{field:"Subject",value:"receipt"}}}),play:async({canvasElement:e})=>{const r=Ee(e).getByRole("combobox",{name:"Clause value"});await Fe.type(r,"s{ArrowDown}{Enter}"),await Re(r).not.toBeInTheDocument()}},u=()=>new Promise(e=>setTimeout(e,60)),ee=(e,r)=>{const i=Array.from(e.querySelectorAll("button")).find(p=>p.textContent?.trim()===r);if(!i)throw new Error(`no button reading "${r}"`);i.click()},se=(e,r)=>{const i=e.querySelector(`[aria-label="${r}"]`);if(!i)throw new Error(`no control labelled "${r}"`);i.click()},xe=(e,r)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set?.call(e,r),e.dispatchEvent(new Event("input",{bubbles:!0}))},me=(e,r)=>{const p=Array.from(e.querySelectorAll("label")).find(te=>te.textContent?.trim()==="Folder name")?.getAttribute("for"),h=p?e.querySelector(`input[id="${p}"]`):null;if(!h)throw new Error("the folder name field is not on screen");xe(h,r)},re=async e=>{ee(e,"Choose a folder"),await u()},w=async(e,r)=>{const i=e.querySelector(`[aria-label="Move to ${r}"]`);if(!i)throw new Error(`no control labelled "Move to ${r}"`);i.getAttribute("aria-expanded")!=="true"&&i.click(),await u()};async function X(e,r,i){await re(e),i?(await w(e,"Inbox"),await w(e,i),se(e,`New folder inside ${i}`)):se(e,"New folder"),await u(),me(e,r),await u(),ee(e,"Create folder")}let le=0;const ne=(e,r)=>new Promise(i=>{le+=1,setTimeout(()=>i({id:`mbx-new-${le}`,label:e,path:r?`${r}/${e}`:e}),400)}),x={name:"Destination — browse the folder tree",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:ne}),play:async({canvasElement:e})=>{await re(e)}},S={name:"Destination — a nested folder and its same-named sibling",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:ne}),play:async({canvasElement:e})=>{await re(e),await w(e,"Inbox"),await w(e,"Travel")}},Se=[{id:"mbx-inbox",label:"Inbox",path:"INBOX"},{id:"mbx-archive",label:"Archive",path:"Archive"},{id:"mbx-work",label:"Work",path:"Work"},{id:"mbx-workshop",label:"Workshop",path:"Workshop"}],L={name:"Destination — a flat namespace (server reports no delimiter)",render:()=>t.jsx(n,{initialRule:{...s,moveMailboxId:"mbx-work"},folders:Se,delimiter:""})},T={name:"New folder — inside the folder you opened",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:ne}),play:async({canvasElement:e})=>{await re(e),await w(e,"Inbox"),await w(e,"Travel"),se(e,"New folder inside Travel"),await u(),me(e,"Car hire")}},pe="The folder was created but the mail server hasn't confirmed it yet, so nothing was attached to it. It's in your folder list — try again in a moment.",Le=()=>new Promise(()=>{}),ue=e=>()=>Promise.reject(new Error(e)),Te=()=>{let e=0;return(r,i)=>(e+=1,e===1?Promise.reject(new Error(pe)):Promise.resolve({id:"mbx-created",label:r,path:i?`${i}/${r}`:r}))},je=(e,r,i)=>new Promise((p,h)=>{i?.addEventListener("abort",()=>h(new DOMException("Aborted","AbortError")))}),j={name:"New folder — creating (waiting for the server)",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:Le}),play:async({canvasElement:e})=>{await X(e,"Receipts")}},k={name:"New folder — create failed (retry / cancel)",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:ue("The folder couldn't be created on the mail server. Please try again.")}),play:async({canvasElement:e})=>{await X(e,"Receipts")}},N={name:"New folder — create timed out (retry / cancel)",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:ue(pe)}),play:async({canvasElement:e})=>{await X(e,"Receipts")}},D={name:"New folder — retry resumes and succeeds",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:Te()}),play:async({canvasElement:e})=>{await X(e,"Receipts","Travel"),await u(),ee(e,"Create folder")}},A={name:"New folder — cancel aborts the wait",render:()=>t.jsx(n,{initialRule:s,onCreateFolder:je}),play:async({canvasElement:e})=>{await X(e,"Receipts"),await u(),ee(e,"Cancel")}},I={render:()=>t.jsx(n,{initialRule:s,labels:[]})},P={render:()=>t.jsx(n,{initialRule:{...s,labelId:"lbl-receipts"}})},M={render:()=>t.jsx(n,{initialRule:s,labels:Array.from({length:20},(e,r)=>({id:`lbl-${r}`,name:`Label ${r+1}`,color:Z[r%Z.length].color}))})},O={render:()=>t.jsx(n,{initialRule:{...s,labelId:"lbl-long"},labels:[{id:"lbl-long",name:"Quarterly compliance filings that need a second look",color:"Purple"},...Z]})};let de=0;const ke=e=>new Promise(r=>{de+=1,setTimeout(()=>r({id:`lbl-new-${de}`,name:e,color:"Default"}),400)}),$={render:()=>t.jsx(n,{initialRule:s,onCreateLabel:ke})},Ne=()=>new Promise((e,r)=>{setTimeout(()=>r(new Error("That name is already taken.")),400)}),_={render:()=>t.jsx(n,{initialRule:s,onCreateLabel:Ne})},W={render:()=>t.jsx(n,{initialRule:ye})},Y={args:{rule:{clauses:[{id:"c1",field:"Subject",value:"receipt"}],matchOperator:"all",moveMailboxId:"mbx-receipts",scope:"once"},folders:c,preview:l(12)}},B={args:{rule:s,folders:c,preview:l(47)}},V={args:{rule:{...s,scope:"until",until:"2026-09-01",name:"Conference"},folders:c,preview:l(31)}},q={render:()=>t.jsx(n,{initialRule:oe})},U={args:{rule:{...s,scope:"until",until:"2027-09-01",name:"Conference"},folders:c,preview:l(31),persisted:!0}},G={args:{rule:{clauses:[],matchOperator:"all",scope:"once"},folders:c,preview:l(0)}},H={args:{rule:s,folders:c,preview:{status:"loading"}}},Q={args:{rule:s,folders:c,preview:l(47,!0)}},J={args:{rule:s,folders:c,preview:{status:"error",reason:"Couldn't reach the server to count."}}},K={render:()=>{const e=["From","Subject","HasWords","ListId","FromDomain"];return t.jsxs("div",{className:"space-y-4 p-4",children:[t.jsx("div",{className:"flex flex-wrap gap-2",children:e.map(r=>t.jsx(ie,{clause:{id:r,field:r,value:ge(r)},onEdit:()=>{},onRemove:()=>{}},r))}),t.jsx("div",{className:"flex flex-wrap gap-2",children:t.jsx(ie,{clause:{id:"d",field:"From",value:"receipts@stripe.com",derived:!0},onEdit:()=>{},onRemove:()=>{}})}),t.jsx(be,{draft:{field:"ListId",value:"python-dev.python.org"},mode:"edit",onChangeField:()=>{},onChangeValue:()=>{},onSubmit:()=>{},onCancel:()=>{}}),t.jsxs("div",{className:"space-y-2",children:[t.jsx(v,{preview:{status:"loading"}}),t.jsx(v,{preview:l(0)}),t.jsx(v,{preview:l(412)}),t.jsx(v,{preview:l(47,!0)}),t.jsx(v,{preview:{status:"error",reason:"Couldn't count."}})]})]})}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} />
}`,...b.parameters?.docs?.source},description:{story:"The full editor, interactive — the shape ticket B and the app consume.",...b.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={{
    ...demoSenderFallbackRule,
    clauses: demoSenderFallbackRule.clauses.slice(0, 1),
    scope: "once",
    name: ""
  }} />
}`,...y.parameters?.docs?.source},description:{story:"One sender behind the whole selection — a single `From` chip, editable like any other.",...y.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoSubjectPrefillRule} />
}`,...g.parameters?.docs?.source},description:{story:`When the senders differ, the prefill falls back to the part the selected
subjects share, so the rule still starts somewhere useful.`,...g.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "From",
      value: ""
    }
  }} />
}`,...C.parameters?.docs?.source},description:{story:`Adding a \`From\` clause, with the value field offering what it knows: the
senders of the messages that were selected lead the list — marked "selected",
and there before a key is pressed — followed by other known addresses. Typing
narrows it; anything typed still stands, match or no match.`,...C.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "FromDomain",
      value: ""
    }
  }} />
}`,...R.parameters?.docs?.source},description:{story:"The same field on a `Domain` clause: the addresses collapse to registrable\ndomains, so the value offered is exactly the string the matcher compares.",...R.parameters?.docs?.description}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} initialClauseEdit={{
    mode: "add",
    draft: {
      field: "From",
      value: "someone@nowhere.test"
    }
  }} />
}`,...F.parameters?.docs?.source},description:{story:`Typing something no known sender matches. The list simply goes away — no
empty panel, no warning, no block on the value. A clause for an address that
has not written yet is a legitimate rule.`,...F.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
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
}`,...E.parameters?.docs?.source},description:{story:"A free-text field is left alone: `Subject` has nothing to draw suggestions\nfrom, so it stays the plain box it was.",...E.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "Destination — browse the folder tree",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={mockCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await openDestinationTree(canvasElement);
  }
}`,...x.parameters?.docs?.source},description:{story:`The destination is chosen from the same browsable tree every other picker
uses: open a folder to see what is inside it, filter to narrow, and make a
new one where you are looking.`,...x.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "Destination — a nested folder and its same-named sibling",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={mockCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await openDestinationTree(canvasElement);
    await openFolder(canvasElement, "Inbox");
    await openFolder(canvasElement, "Travel");
  }
}`,...S.parameters?.docs?.source},description:{story:`Two folders named Receipts, one at the top level and one inside Travel. The
tree tells them apart by where they sit; a list of leaf names could not.`,...S.parameters?.docs?.description}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "Destination — a flat namespace (server reports no delimiter)",
  render: () => <LiveEditor initialRule={{
    ...demoRule,
    moveMailboxId: "mbx-work"
  }} folders={flatFolders} delimiter="" />
}`,...L.parameters?.docs?.source},description:{story:"A flat namespace, where the chosen destination reads as its whole path —\n`Work`, not one segment per character.",...L.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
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
}`,...T.parameters?.docs?.source},description:{story:"A new folder is made inside the folder the tree is looking at, so a filter can\npoint at `Travel/Car hire` without leaving the editor.",...T.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "New folder — creating (waiting for the server)",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={neverResolvesCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
  }
}`,...j.parameters?.docs?.source},description:{story:`The folder is a dependent write for the filter, so creating it waits for the
mail server to confirm the folder before it can be picked as the destination.
The wait is held in the form, which refuses a second submit while it runs.`,...j.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "New folder — create failed (retry / cancel)",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={rejectingCreateFolder("The folder couldn't be created on the mail server. Please try again.")} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
  }
}`,...k.parameters?.docs?.source},description:{story:`The folder create failed on the mail server. The rule is not committed against
a folder that does not exist: the error is surfaced inline with the create form
still open, so the create can be retried or cancelled.`,...k.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "New folder — create timed out (retry / cancel)",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={rejectingCreateFolder(TIMEOUT_MESSAGE)} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
  }
}`,...N.parameters?.docs?.source},description:{story:`The folder create was never confirmed within the wait bound. Distinct from a
hard failure — the message names the timeout — and, like a failure, leaves no
folder selected, so no filter is written against it.`,...N.parameters?.docs?.description}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "New folder — retry resumes and succeeds",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={failThenSucceedCreateFolder()} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts", "Travel");
    await tick();
    clickText(canvasElement, "Create folder");
  }
}`,...D.parameters?.docs?.source},description:{story:`Retry is a resume: the first attempt times out (the folder was made but not yet
confirmed), and pressing "Create folder" again with the same name resolves —
the hook re-waits on the folder it already made rather than re-creating it, so
the retry the failure message points at actually works.`,...D.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "New folder — cancel aborts the wait",
  render: () => <LiveEditor initialRule={demoRule} onCreateFolder={abortAwareCreateFolder} />,
  play: async ({
    canvasElement
  }) => {
    await createFolderFromTree(canvasElement, "Receipts");
    await tick();
    clickText(canvasElement, "Cancel");
  }
}`,...A.parameters?.docs?.source},description:{story:`Cancelling while the create is in flight aborts the wait: the create promise
rejects with an AbortError the form swallows, so no destination binds after
the user backed out — the form just closes.`,...A.parameters?.docs?.description}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} labels={[]} />
}`,...I.parameters?.docs?.source},description:{story:'No labels exist yet in the account — the select offers only "No label".',...I.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={{
    ...demoRule,
    labelId: "lbl-receipts"
  }} />
}`,...P.parameters?.docs?.source},description:{story:"A rule that already applies a label — the chip renders next to the select.",...P.parameters?.docs?.description}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} labels={Array.from({
    length: 20
  }, (_, i) => ({
    id: \`lbl-\${i}\`,
    name: \`Label \${i + 1}\`,
    color: demoLabels[i % demoLabels.length].color
  }))} />
}`,...M.parameters?.docs?.source},description:{story:"Many labels in the account — the select scrolls rather than the layout growing.",...M.parameters?.docs?.description}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={{
    ...demoRule,
    labelId: "lbl-long"
  }} labels={[{
    id: "lbl-long",
    name: "Quarterly compliance filings that need a second look",
    color: "Purple"
  }, ...demoLabels]} />
}`,...O.parameters?.docs?.source},description:{story:"A long label name truncates in the chip rather than overflowing the row.",...O.parameters?.docs?.description}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} onCreateLabel={mockCreateLabel} />
}`,...$.parameters?.docs?.source},description:{story:`The label select offers a "＋ New label…" option because \`onCreateLabel\` is
wired (issue #26). Choosing it reveals a name field; on resolve the label is
added to the select and picked as the action. Without the prop the option
never shows — the editor stays data-agnostic.`,...$.parameters?.docs?.description}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoRule} onCreateLabel={mockCreateLabelFailure} />
}`,..._.parameters?.docs?.source},description:{story:"Creating a label from the picker can fail — the field stays open with the reason.",..._.parameters?.docs?.description}}};W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoVocabularyRule} />
}`,...W.parameters?.docs?.source},description:{story:'Literal clauses joined with "or", including the ticket-B ListId and FromDomain fields.',...W.parameters?.docs?.description}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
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
}`,...Y.parameters?.docs?.source},description:{story:'A one-time rule — no name, the commit reads "Apply now".',...Y.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: READY(47)
  }
}`,...B.parameters?.docs?.source},description:{story:'Standing scope — the "keep doing this" rule.',...B.parameters?.docs?.description}}};V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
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
}`,...V.parameters?.docs?.source},description:{story:"Timed scope — the name and a date the rule stops on.",...V.parameters?.docs?.description}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  render: () => <LiveEditor initialRule={demoSenderFallbackRule} />
}`,...q.parameters?.docs?.source},description:{story:`Clauses derived from the selection (#251) as chips: ordinary visible,
editable chips, not an invisible substitution.`,...q.parameters?.docs?.description}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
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
}`,...U.parameters?.docs?.source},description:{story:`Editing a persisted filter (reader #266): scope and expiry stay live and
editable — a standing filter can move to "until a date" and back, or its date
can change. "Just once" drops out of the scope toggle since no saved filter
can hold it.`,...U.parameters?.docs?.description}}};G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  args: {
    rule: {
      clauses: [],
      matchOperator: "all",
      scope: "once"
    },
    folders: demoFolders,
    preview: READY(0)
  }
}`,...G.parameters?.docs?.source},description:{story:"Nothing to match yet — the commit says why it is blocked.",...G.parameters?.docs?.description}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: {
      status: "loading"
    }
  }
}`,...H.parameters?.docs?.source},description:{story:"The live count while it recomputes — the commit waits for it to settle.",...H.parameters?.docs?.description}}};Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: READY(47, true)
  }
}`,...Q.parameters?.docs?.source},description:{story:`The previewed set changed under the rule — recounting, never blank, and the
"Save rule" button is held disabled until the count that will be applied is
the count on screen (RFC 038's previewed-set-equals-applied-set contract).`,...Q.parameters?.docs?.description}}};J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  args: {
    rule: demoRule,
    folders: demoFolders,
    preview: {
      status: "error",
      reason: "Couldn't reach the server to count."
    }
  }
}`,...J.parameters?.docs?.source},description:{story:"The preview failed — the count region raises it, the editor stays usable.",...J.parameters?.docs?.description}}};K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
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
}`,...K.parameters?.docs?.source},description:{story:"Every clause chip in isolation, including the edit state.",...K.parameters?.docs?.description}}};const Jr=["Interactive","MatchOnSenderProperty","MatchOnSubjectProperty","ClauseValueSuggestions","DomainClauseSuggestions","ClauseValueNoMatches","SubjectClauseStaysFreeText","DestinationTree","DestinationNestedFolders","DestinationFlatNamespace","NewFolderInsideAnother","NewFolderCreating","NewFolderCreateFailed","NewFolderCreateTimedOut","NewFolderCreateRetrySucceeds","NewFolderCreateCancelledMidWait","NoLabels","WithLabelSelected","ManyLabels","LongLabelNames","WithNewLabelOption","LabelCreateError","AnyOfTheseClauses","OneTimeMove","Standing","UntilADate","DerivedSenderChips","Persisted","BlockedEmpty","PreviewLoading","PreviewStale","PreviewError","ChipGallery"];export{W as AnyOfTheseClauses,G as BlockedEmpty,K as ChipGallery,F as ClauseValueNoMatches,C as ClauseValueSuggestions,q as DerivedSenderChips,L as DestinationFlatNamespace,S as DestinationNestedFolders,x as DestinationTree,R as DomainClauseSuggestions,b as Interactive,_ as LabelCreateError,O as LongLabelNames,M as ManyLabels,y as MatchOnSenderProperty,g as MatchOnSubjectProperty,A as NewFolderCreateCancelledMidWait,k as NewFolderCreateFailed,D as NewFolderCreateRetrySucceeds,N as NewFolderCreateTimedOut,j as NewFolderCreating,T as NewFolderInsideAnother,I as NoLabels,Y as OneTimeMove,U as Persisted,J as PreviewError,H as PreviewLoading,Q as PreviewStale,B as Standing,E as SubjectClauseStaysFreeText,V as UntilADate,P as WithLabelSelected,$ as WithNewLabelOption,Jr as __namedExportsOrder,Qr as default};
