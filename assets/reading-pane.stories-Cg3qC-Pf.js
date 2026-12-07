import{j as e,r as y}from"./iframe-DcQUd8TX.js";import{A as E}from"./attachment-list-DxwU8TrL.js";import{a as k}from"./message-body-view-BblouLL7.js";import{a as w,E as u,C as S}from"./reading-pane-BxchaFJQ.js";import{S as R}from"./star-DImUQykP.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-f5ORy7GY.js";import"./createLucideIcon-cebxmw7o.js";import"./chevron-right-DWX2szMI.js";import"./circle-alert-CGF2Gdx6.js";import"./download-C2RdnENt.js";import"./loader-circle-D72zYNwN.js";import"./mail-BrYjS5O1.js";import"./paperclip-BAO4oA0a.js";import"./attachment-file-lxgUGUUR.js";import"./cn-IyxL_b2c.js";import"./purify.es-BGCr_sdL.js";import"./isolated-email-frame-CohSLweF.js";import"./use-gesture-react.esm-BXznrTfL.js";import"./shield-alert-R1321kTO.js";import"./row-keyboard-4SpR8O0u.js";import"./avatar-B_WiomlC.js";import"./mail-action-toolbar-jSy_2AUD.js";import"./info-BM0eFF_l.js";import"./button-BBLZgXZ0.js";import"./folder-input-Bgoaw3Uf.js";import"./reply-all-BUJQ9iY-.js";import"./reply-CJoL35ku.js";import"./trash-zoajb397.js";import"./inbox-DL4_G7mX.js";import"./kbd-WYWhtgja.js";const{expect:c,userEvent:x,within:B}=__STORYBOOK_MODULE_TEST__,N={subject:"Q3 planning notes",messages:[{id:"msg-1",fromName:"Alex Rivera",fromEmail:"alex@example.com",toLabel:"you",dateLabel:"Yesterday, 14:02",snippet:"Here's where we landed after the call…",bodyHtml:"<p>Here's where we landed after the call. The roadmap stands.</p>"},{id:"msg-2",fromName:"Jamie Chen",fromEmail:"jamie@example.com",toLabel:"Alex Rivera, you",dateLabel:"Today, 09:11",snippet:"Thanks — I'll circulate the deck this afternoon.",bodyHtml:"<p>Thanks for the summary. I'll circulate the deck this afternoon and follow up with finance.</p><ul><li>Confirm headcount</li><li>Lock the budget</li></ul>",expanded:!0}]},f={subject:"Node Weekly — Issue 540",messages:[{id:"nl-1",fromName:"Node Weekly",fromEmail:"news@nodeweekly.example",toLabel:"you",dateLabel:"Today, 08:00",snippet:"Node.js 24 hits LTS, and more…",framed:!0,expanded:!0,bodyHtml:`<table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
    <tr><td width="600" style="width:600px;background:#83cd29;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#ffffff;">
        <h1 style="margin:0;font-size:26px;">Node Weekly</h1>
        <p style="margin:4px 0 0;font-size:14px;">Issue 540</p>
    </td></tr>
    <tr><td width="600" style="width:600px;padding:24px;font-family:Georgia,serif;color:#1a1a1a;">
        <h2 style="font-size:18px;color:#111;">Node.js 24 hits LTS</h2>
        <p>The permission model graduated from experimental and the test runner picked up snapshot testing.</p>
        <p><a href="https://example.com/issue/540" style="color:#43853d;">Read the full issue &rarr;</a></p>
    </td></tr>
</table>`}]},de={title:"Mail/Reading",component:w,parameters:{layout:"fullscreen"},render:t=>e.jsx("div",{className:"h-screen border border-line",children:e.jsx(w,{...t})})},p={args:{thread:N}},n={args:{thread:f}},h={id:"row-1",fromName:"Jamie Chen",fromEmail:"jamie@example.com",toLabel:"Alex Rivera, you",dateLabel:"Today, 09:11",snippet:"Thanks — I'll circulate the deck this afternoon.",bodyHtml:"<p>Thanks for the summary. I'll circulate the deck this afternoon.</p>"},o={tags:["!dev"],render:function(){const[a,s]=y.useState(!0);return e.jsx("div",{className:"max-w-3xl border border-line",children:a?e.jsx(u,{message:h,onHeaderClick:()=>s(!1)}):e.jsx(S,{message:h,onClick:()=>s(!0)})})},play:async({canvasElement:t})=>{const a=B(t),s=()=>a.getByRole("button",{name:"Collapse message"});await x.click(s()),await c(a.queryByTitle("Email content")).not.toBeInTheDocument(),await x.click(a.getByRole("button",{name:/Jamie Chen/})),await c(s()).toBeVisible(),await c(a.getByTitle("Email content")).toBeVisible()}},j=()=>{const[t,a]=y.useState([{attachmentId:"part-2",kind:"file",filename:"Q3 board pack.pdf",typeLabel:"PDF",sizeOctets:2411724,download:{status:"idle"}},{attachmentId:"part-3",kind:"file",filename:"headcount.csv",typeLabel:"CSV",sizeOctets:4180,download:{status:"idle"}}]),s=(r,m)=>a(T=>T.map(g=>g.attachmentId===r?{...g,download:m}:g));return e.jsx(E,{className:"mt-4",attachments:t,onToggleOpen:()=>{},onDownload:r=>{s(r,{status:"downloading"}),setTimeout(()=>s(r,{status:"idle"}),900)}})},i={render:()=>e.jsx("div",{className:"max-w-3xl border border-line",children:e.jsx(u,{message:h,to:e.jsx(e.Fragment,{children:"to Alex Rivera and 2 others"}),indicators:e.jsx("div",{className:"mt-0.5 flex items-center gap-1",children:e.jsx(R,{className:"size-3.5 fill-current text-warning"})}),body:e.jsxs("div",{className:"mt-3",children:[e.jsx(k,{html:h.bodyHtml,category:"personal",allowImages:!0}),e.jsx(j,{})]})})})},b={...f.messages[0],id:"symmetry-1"},C=t=>{const a=t.querySelector("[data-pane]"),s=a?.querySelector(".message-body-frame");if(!a||!s)throw new Error("no framed message body in the pane");const r=a.getBoundingClientRect(),m=s.getBoundingClientRect();return{left:m.left-r.left,right:r.right-m.right}},v=async t=>{const{left:a,right:s}=C(t);await c(Math.abs(a-s)).toBeLessThan(1),await c(Math.abs(a)).toBeLessThan(1)},d={tags:["!dev"],render:()=>e.jsx("div",{"data-pane":!0,className:"w-[900px] bg-canvas",children:e.jsx(u,{message:b})}),play:async({canvasElement:t})=>{await v(t)}},l={tags:["!dev"],render:()=>e.jsx("div",{"data-pane":!0,className:"w-[390px] bg-canvas",children:e.jsx(u,{message:b})}),play:async({canvasElement:t})=>{await v(t)}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    thread
  }
}`,...p.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    thread: newsletterThread
  }
}`,...n.parameters?.docs?.source},description:{story:`A designed newsletter rendered through the real sanitize → sandboxed-iframe
 pipeline — the same rendering the live app shows (#940). It brings its own
 background and its own 24px padding and keeps both, undoubled.`,...n.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: function RowDisclosureRender() {
    const [expanded, setExpanded] = useState(true);
    return <div className="max-w-3xl border border-line">
                {expanded ? <ExpandedMessage message={row} onHeaderClick={() => setExpanded(false)} /> : <CollapsedMessage message={row} onClick={() => setExpanded(true)} />}
            </div>;
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const collapse = () => canvas.getByRole("button", {
      name: "Collapse message"
    });
    await userEvent.click(collapse());
    await expect(canvas.queryByTitle("Email content")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", {
      name: /Jamie Chen/
    }));
    await expect(collapse()).toBeVisible();
    await expect(canvas.getByTitle("Email content")).toBeVisible();
  }
}`,...o.parameters?.docs?.source},description:{story:`The chevron beside the sender is the disclosure control, not a picture of
 one: press it to put the message away and press the row to bring it back.
 Reclaiming the space a long message takes is what a reader aims at it for.`,...o.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <div className="max-w-3xl border border-line">
            <ExpandedMessage message={row} to={<>to Alex Rivera and 2 others</>} indicators={<div className="mt-0.5 flex items-center gap-1">
                        <Star className="size-3.5 fill-current text-warning" />
                    </div>} body={<div className="mt-3">
                        <MessageBodyView html={row.bodyHtml} category="personal" allowImages />
                        <ThreadAttachments />
                    </div>} />
        </div>
}`,...i.parameters?.docs?.source},description:{story:`The expanded row as \`MessageCard\` composes it when the message carries files
(#683): body first, attachment list under it. The indicators row holds no
paperclip — the list below is the affordance, and a second paperclip beside
the live star button only reads as a control that does nothing.`,...i.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <div data-pane className="w-[900px] bg-canvas">
            <ExpandedMessage message={framedRow} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    await assertSymmetric(canvasElement);
  }
}`,...d.parameters?.docs?.source},description:{story:"A designed newsletter on a desktop reading column.",...d.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <div data-pane className="w-[390px] bg-canvas">
            <ExpandedMessage message={framedRow} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    await assertSymmetric(canvasElement);
  }
}`,...l.parameters?.docs?.source},description:{story:`The same at a phone width, where the gutter is half as wide and a lost
 right margin is half the pane's breathing room.`,...l.parameters?.docs?.description}}};const le=["WithThread","Newsletter","RowDisclosure","ExpandedRowWithAttachments","FramedBodySitsSquareInThePane","FramedBodySitsSquareOnAPhone"];export{i as ExpandedRowWithAttachments,d as FramedBodySitsSquareInThePane,l as FramedBodySitsSquareOnAPhone,n as Newsletter,o as RowDisclosure,p as WithThread,le as __namedExportsOrder,de as default};
