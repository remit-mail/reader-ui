import{Q as o}from"./quoted-text-BxYfCIGe.js";import"./iframe-CupnK-LR.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-O21KVgeM.js";import"./createLucideIcon-DFQQEYhr.js";import"./chevron-right-oASp2gMu.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const g={title:"Mail/Reading",component:o,parameters:{layout:"padded"}},a=`
    <p>Thanks for the quick turnaround on the proposal.</p>
    <p>A couple of follow-ups before Friday:</p>
    <ul>
        <li>Can we confirm the <strong>delivery window</strong>?</li>
        <li>See the earlier thread for the pricing notes:</li>
    </ul>
    <blockquote><p>The original quote stands through end of quarter.</p></blockquote>
    <p>More context on the <a href="https://example.com/brief">shared brief</a>.</p>
`,r=["Thanks for the quick turnaround on the proposal.","","A couple of follow-ups before Friday:","- Can we confirm the delivery window?","- See the earlier thread for the pricing notes."].join(`
`),e={args:{text:r,html:a,senderName:"Dana Whitfield",date:"Jun 24, 2026, 9:14 AM"},play:async({canvasElement:n})=>{n.querySelector("button")?.click()}},t={tags:["!dev"],args:{text:r,senderName:"Dana Whitfield"},play:async({canvasElement:n})=>{n.querySelector("button")?.click()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    text: quotedPlainText,
    html: quotedHtml,
    senderName: "Dana Whitfield",
    date: "Jun 24, 2026, 9:14 AM"
  },
  play: async ({
    canvasElement
  }) => {
    canvasElement.querySelector("button")?.click();
  }
}`,...e.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  args: {
    text: quotedPlainText,
    senderName: "Dana Whitfield"
  },
  play: async ({
    canvasElement
  }) => {
    canvasElement.querySelector("button")?.click();
  }
}`,...t.parameters?.docs?.source}}};const q=["ExpandedHtml","PlainTextOnly"];export{e as ExpandedHtml,t as PlainTextOnly,q as __namedExportsOrder,g as default};
