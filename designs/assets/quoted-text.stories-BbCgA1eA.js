import{Q as r}from"./quoted-text-DCBjR1XZ.js";import"./iframe-AD56Mv96.js";import"./preload-helper-PPVm8Dsz.js";import"./chevron-down-TJalW0cz.js";import"./createLucideIcon-B59oU-0Y.js";import"./chevron-right-C23SHoMI.js";import"./button-CQZoAGh1.js";import"./cn-9uPUWyqs.js";const h={title:"Mail/Reading",component:r,parameters:{layout:"padded"}},o=`
    <p>Thanks for the quick turnaround on the proposal.</p>
    <p>A couple of follow-ups before Friday:</p>
    <ul>
        <li>Can we confirm the <strong>delivery window</strong>?</li>
        <li>See the earlier thread for the pricing notes:</li>
    </ul>
    <blockquote><p>The original quote stands through end of quarter.</p></blockquote>
    <p>More context on the <a href="https://example.com/brief">shared brief</a>.</p>
`,a=["Thanks for the quick turnaround on the proposal.","","A couple of follow-ups before Friday:","- Can we confirm the delivery window?","- See the earlier thread for the pricing notes."].join(`
`),e={args:{text:a,html:o,senderName:"Dana Whitfield",date:"Jun 24, 2026, 9:14 AM"},play:async({canvasElement:n})=>{n.querySelector("button")?.click()}},t={tags:["!dev"],args:{text:a,senderName:"Dana Whitfield"},play:async({canvasElement:n})=>{n.querySelector("button")?.click()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source}}};const f=["ExpandedHtml","PlainTextOnly"];export{e as ExpandedHtml,t as PlainTextOnly,f as __namedExportsOrder,h as default};
