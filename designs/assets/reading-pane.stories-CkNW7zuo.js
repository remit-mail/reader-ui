import{j as e,r as u}from"./iframe-AD56Mv96.js";import{E as l,C as v,A as E}from"./reading-pane-8DRUj_94.js";import{M as g}from"./message-body-view-CS0j0hz2.js";import{S as B}from"./star-DnftViL-.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-TJalW0cz.js";import"./createLucideIcon-B59oU-0Y.js";import"./chevron-right-C23SHoMI.js";import"./download-Cowv-l-d.js";import"./loader-circle-Dq9IqyMI.js";import"./mail-Dv89gNPB.js";import"./paperclip-CJ1xr7yn.js";import"./attachment-file-lxgUGUUR.js";import"./cn-9uPUWyqs.js";import"./failure-alert-B9we_8_c.js";import"./circle-alert-Bo5rHl5H.js";import"./triangle-alert-BvnZVvgo.js";import"./x-CbrOED-o.js";import"./button-link-DI_7Fy9u.js";import"./button-CQZoAGh1.js";import"./alert-D-Qc31Jr.js";import"./row-keyboard-4SpR8O0u.js";import"./sender-avatar-_7ISOCre.js";import"./useTimeout-yBjmUrok.js";import"./picture-url-B45LwYtc.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";const{expect:c,userEvent:h,within:S}=__STORYBOOK_MODULE_TEST__,x={fromName:"Jamie Chen",fromEmail:"jamie@example.com",snippet:"Thanks — I'll circulate the deck this afternoon."},y="<p>Thanks for the summary. I'll circulate the deck this afternoon.</p>",k=`<table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
    <tr><td width="600" style="width:600px;background:#83cd29;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#ffffff;">
        <h1 style="margin:0;font-size:26px;">Node Weekly</h1>
        <p style="margin:4px 0 0;font-size:14px;">Issue 540</p>
    </td></tr>
    <tr><td width="600" style="width:600px;padding:24px;font-family:Georgia,serif;color:#1a1a1a;">
        <h2 style="font-size:18px;color:#111;">Node.js 24 hits LTS</h2>
        <p>The permission model graduated from experimental and the test runner picked up snapshot testing.</p>
        <p><a href="https://example.com/issue/540" style="color:#43853d;">Read the full issue &rarr;</a></p>
    </td></tr>
</table>`,ae={title:"Mail/Reading",component:l,parameters:{layout:"fullscreen"},args:{message:x,onHeaderClick:()=>{},body:e.jsx(g,{html:y,category:"personal",allowImages:!0})}},r={tags:["!dev"],render:function(t){const[s,n]=u.useState(!0);return e.jsx("div",{className:"max-w-3xl border border-border",children:s?e.jsx(l,{...t,onHeaderClick:()=>n(!1)}):e.jsx(v,{message:x,onClick:()=>n(!0)})})},play:async({canvasElement:a})=>{const t=S(a),s=()=>t.getByRole("button",{name:"Collapse message"});await h.click(s()),await c(t.queryByTitle("Email content")).not.toBeInTheDocument(),await h.click(t.getByRole("button",{name:/Jamie Chen/})),await c(s()).toBeVisible(),await c(t.getByTitle("Email content")).toBeVisible()}},T=()=>{const[a,t]=u.useState([{attachmentId:"part-2",kind:"file",filename:"Q3 board pack.pdf",typeLabel:"PDF",sizeOctets:2411724,download:{status:"idle"}},{attachmentId:"part-3",kind:"file",filename:"headcount.csv",typeLabel:"CSV",sizeOctets:4180,download:{status:"idle"}}]),s=(n,m)=>t(b=>b.map(p=>p.attachmentId===n?{...p,download:m}:p));return e.jsx(E,{className:"mt-4",attachments:a,onToggleOpen:()=>{},onDownload:n=>{s(n,{status:"downloading"}),setTimeout(()=>s(n,{status:"idle"}),900)}})},o={args:{to:e.jsx(e.Fragment,{children:"to Alex Rivera and 2 others"}),indicators:e.jsx("div",{className:"mt-0.5 flex items-center gap-1",children:e.jsx(B,{className:"size-3.5 fill-current text-warning"})}),body:e.jsxs("div",{className:"mt-3",children:[e.jsx(g,{html:y,category:"personal",allowImages:!0}),e.jsx(T,{})]})},render:a=>e.jsx("div",{className:"max-w-3xl border border-border",children:e.jsx(l,{...a})})},w=e.jsx(g,{className:"mt-3",html:k,category:"newsletter",allowImages:!0}),j=a=>{const t=a.querySelector("[data-pane]"),s=t?.querySelector(".message-body-frame");if(!t||!s)throw new Error("no framed message body in the pane");const n=t.getBoundingClientRect(),m=s.getBoundingClientRect();return{left:m.left-n.left,right:n.right-m.right}},f=async a=>{const{left:t,right:s}=j(a);await c(Math.abs(t-s)).toBeLessThan(1),await c(Math.abs(t)).toBeLessThan(1)},i={args:{body:w},render:a=>e.jsx("div",{"data-pane":!0,className:"w-[900px] bg-background",children:e.jsx(l,{...a})}),play:async({canvasElement:a})=>{await f(a)}},d={tags:["!dev"],args:{body:w},render:a=>e.jsx("div",{"data-pane":!0,className:"w-[390px] bg-background",children:e.jsx(l,{...a})}),play:async({canvasElement:a})=>{await f(a)}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: function RowDisclosureRender(args) {
    const [expanded, setExpanded] = useState(true);
    return <div className="max-w-3xl border border-border">
                {expanded ? <ExpandedMessage {...args} onHeaderClick={() => setExpanded(false)} /> : <CollapsedMessage message={message} onClick={() => setExpanded(true)} />}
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
}`,...r.parameters?.docs?.source},description:{story:`The chevron beside the sender is the disclosure control, not a picture of
 one: press it to put the message away and press the row to bring it back.
 Reclaiming the space a long message takes is what a reader aims at it for.`,...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    to: <>to Alex Rivera and 2 others</>,
    indicators: <div className="mt-0.5 flex items-center gap-1">
                <Star className="size-3.5 fill-current text-warning" />
            </div>,
    body: <div className="mt-3">
                <MessageBodyView html={bodyHtml} category="personal" allowImages />
                <ThreadAttachments />
            </div>
  },
  render: args => <div className="max-w-3xl border border-border">
            <ExpandedMessage {...args} />
        </div>
}`,...o.parameters?.docs?.source},description:{story:`The expanded row as \`MessageCard\` composes it when the message carries files
(#683): body first, attachment list under it. The indicators row holds no
paperclip — the list below is the affordance, and a second paperclip beside
the live star button only reads as a control that does nothing.`,...o.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    body: framedBody
  },
  render: args => <div data-pane className="w-[900px] bg-background">
            <ExpandedMessage {...args} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    await assertSymmetric(canvasElement);
  }
}`,...i.parameters?.docs?.source},description:{story:"A designed newsletter on a desktop reading column.",...i.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  args: {
    body: framedBody
  },
  render: args => <div data-pane className="w-[390px] bg-background">
            <ExpandedMessage {...args} />
        </div>,
  play: async ({
    canvasElement
  }) => {
    await assertSymmetric(canvasElement);
  }
}`,...d.parameters?.docs?.source},description:{story:`The same at a phone width, where the gutter is half as wide and a lost
 right margin is half the pane's breathing room.`,...d.parameters?.docs?.description}}};const te=["RowDisclosure","ExpandedRowWithAttachments","FramedBodySitsSquareInThePane","FramedBodySitsSquareOnAPhone"];export{o as ExpandedRowWithAttachments,i as FramedBodySitsSquareInThePane,d as FramedBodySitsSquareOnAPhone,r as RowDisclosure,te as __namedExportsOrder,ae as default};
