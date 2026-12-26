import{j as r,r as y}from"./iframe-CupnK-LR.js";import{C as P}from"./compose-language-chip-D94I_7qu.js";import{C as S}from"./compose-mode-toggle-PSEtHuH_.js";import{P as B}from"./plain-text-editor-BOrIDfuK.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./compose-language-VEsryxiM.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./dropdown-menu-By3CdKIy.js";import"./chevron-right-oASp2gMu.js";import"./createLucideIcon-DFQQEYhr.js";import"./check-DbeHJhw9.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./DirectionContext-ABOZY7Yp.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./store-BXstjXp3.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";import"./info-BZB0Kc5B.js";import"./x-B7EjNfBT.js";import"./rich-text-document-D72bevi7.js";import"./purify.es-BGCr_sdL.js";import"./alert-CUDljE4a.js";const{expect:n,fn:A,userEvent:E}=__STORYBOOK_MODULE_TEST__,f=["| Region | Total |","| --- | --- |","| EMEA | 412 |","| Americas | 388 |"].join(`
`),v=['<meta charset="utf-8">',"<style>.hdr{color:#c00}</style>",'<h2 class="hdr" style="color:#c00">Quarterly numbers</h2>',"<p>Highlights <strong>this quarter</strong>:</p>","<table><thead><tr><th>Region</th><th>Total</th></tr></thead>","<tbody><tr><td>EMEA</td><td>412</td></tr></tbody></table>",'<script>fetch("https://tracker.example/steal")<\/script>'].join(""),w="Quarterly numbers Highlights this quarter:",L=({initial:e="",onSubmit:t})=>{const[a,o]=y.useState(e),[m,T]=y.useState("plain"),[b,C]=y.useState("nl");return r.jsx(B,{value:a,onChange:o,onSubmit:t,lang:b,trailing:r.jsxs(r.Fragment,{children:[r.jsx(P,{language:b,languages:["nl","en","de"],source:"detected",onSelect:C}),r.jsx(S,{mode:m,onToggle:()=>T(m==="plain"?"rich":"plain")})]})})},Pt={title:"Text editing/PlainTextEditor",component:L,parameters:{layout:"centered"},decorators:[e=>r.jsx("div",{"data-testid":"body-area",className:"flex h-[420px] w-[640px] flex-col overflow-auto rounded-md border border-border bg-background",children:r.jsx(e,{})})]},x=async(e,t)=>{const a=e.querySelector("[data-testid=compose-body-plain]");if(!a)throw new Error("the plain surface is not mounted");a.focus();const o=new DataTransfer;return t.html!==void 0&&o.setData("text/html",t.html),t.text!==void 0&&o.setData("text/plain",t.text),a.dispatchEvent(new ClipboardEvent("paste",{bubbles:!0,cancelable:!0,clipboardData:o})),a},p={name:"Empty"},d={name:"A written note",args:{initial:`Thanks — that works for me.

I'll send the deck tomorrow morning, before the standup.`}},s={name:"Holding a pasted pipe table",args:{initial:`Numbers for the quarter:

${f}
`}},u={name:"Pasting a web page",play:async({canvasElement:e})=>{const t=await x(e,{html:v,text:w});await n(t.value).toContain("## Quarterly numbers"),await n(t.value).toContain("| EMEA | 412 |"),await n(t.value).not.toContain("<script"),await n(t.value).not.toContain("style=")}},h={name:"Pasting a clipboard with no HTML",play:async({canvasElement:e})=>{const t=await x(e,{text:"Ship it on Friday."});await n(t.value).toBe("Ship it on Friday.")}},i={name:"Ctrl+Shift+V takes the text flavour",play:async({canvasElement:e})=>{const t=e.querySelector("[data-testid=compose-body-plain]");if(!t)throw new Error("the plain surface is not mounted");t.focus(),t.dispatchEvent(new KeyboardEvent("keydown",{bubbles:!0,cancelable:!0,key:"v",ctrlKey:!0,shiftKey:!0})),await x(e,{html:v,text:w}),await n(t.value).toBe(w),await n(t.value).not.toContain("|")}},c={name:"Pasting an image on its own",play:async({canvasElement:e})=>{const t=await x(e,{html:'<img src="https://example.com/cat.png">',text:""});await n(t.value).toBe(""),await n(e.textContent).toContain("Nothing to paste. The copied content was an image, or had no text in it.")}},g={name:"Cmd+Enter sends",args:{initial:"Ready to go.",onSubmit:A()},play:async({args:e,canvasElement:t})=>{const a=t.querySelector("[data-testid=compose-body-plain]");if(!a)throw new Error("the plain surface is not mounted");await E.click(a),await E.keyboard("{Meta>}{Enter}{/Meta}"),await n(e.onSubmit).toHaveBeenCalled()}},l={name:"At 390",args:{initial:f},decorators:[e=>r.jsx("div",{className:"flex h-[420px] w-[390px] flex-col overflow-auto rounded-md border border-border bg-background",children:r.jsx(e,{})})],play:async({canvasElement:e})=>{const t=e.querySelector("[data-testid=compose-mode-toggle]"),a=e.firstElementChild;if(!t||!a)throw new Error("the toolbar is not mounted");const o=t.getBoundingClientRect(),m=a.getBoundingClientRect();await n(o.right).toBeLessThanOrEqual(m.right+1),await n(t).toHaveAttribute("aria-pressed","true")}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "Empty"
}`,...p.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "A written note",
  args: {
    initial: "Thanks — that works for me.\\n\\nI'll send the deck tomorrow morning, before the standup."
  }
}`,...d.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "Holding a pasted pipe table",
  args: {
    initial: \`Numbers for the quarter:\\n\\n\${PIPE_TABLE}\\n\`
  }
}`,...s.parameters?.docs?.source},description:{story:"Monospace with no soft wrap, so the columns line up as a table.",...s.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "Pasting a web page",
  play: async ({
    canvasElement
  }) => {
    const textarea = await dispatchPaste(canvasElement, {
      html: CLIPBOARD_HTML,
      text: CLIPBOARD_TEXT
    });
    await expect(textarea.value).toContain("## Quarterly numbers");
    await expect(textarea.value).toContain("| EMEA | 412 |");
    await expect(textarea.value).not.toContain("<script");
    await expect(textarea.value).not.toContain("style=");
  }
}`,...u.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "Pasting a clipboard with no HTML",
  play: async ({
    canvasElement
  }) => {
    const textarea = await dispatchPaste(canvasElement, {
      text: "Ship it on Friday."
    });
    await expect(textarea.value).toBe("Ship it on Friday.");
  }
}`,...h.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "Ctrl+Shift+V takes the text flavour",
  play: async ({
    canvasElement
  }) => {
    const textarea = canvasElement.querySelector<HTMLTextAreaElement>("[data-testid=compose-body-plain]");
    if (!textarea) throw new Error("the plain surface is not mounted");
    textarea.focus();
    textarea.dispatchEvent(new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "v",
      ctrlKey: true,
      shiftKey: true
    }));
    await dispatchPaste(canvasElement, {
      html: CLIPBOARD_HTML,
      text: CLIPBOARD_TEXT
    });
    await expect(textarea.value).toBe(CLIPBOARD_TEXT);
    await expect(textarea.value).not.toContain("|");
  }
}`,...i.parameters?.docs?.source},description:{story:"`Ctrl+Shift+V` takes the text flavour, matching Gmail and Apple Mail.",...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "Pasting an image on its own",
  play: async ({
    canvasElement
  }) => {
    const textarea = await dispatchPaste(canvasElement, {
      html: '<img src="https://example.com/cat.png">',
      text: ""
    });
    await expect(textarea.value).toBe("");
    await expect(canvasElement.textContent).toContain("Nothing to paste. The copied content was an image, or had no text in it.");
  }
}`,...c.parameters?.docs?.source},description:{story:`The one paste that gets a notice is the one that inserts nothing. A paste with
no visible result is the dead button the repo's error rule forbids.`,...c.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "Cmd+Enter sends",
  args: {
    initial: "Ready to go.",
    onSubmit: fn()
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const textarea = canvasElement.querySelector<HTMLTextAreaElement>("[data-testid=compose-body-plain]");
    if (!textarea) throw new Error("the plain surface is not mounted");
    await userEvent.click(textarea);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.onSubmit).toHaveBeenCalled();
  }
}`,...g.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "At 390",
  args: {
    initial: PIPE_TABLE
  },
  decorators: [Story => <div className="flex h-[420px] w-[390px] flex-col overflow-auto rounded-md border border-border bg-background">
                <Story />
            </div>],
  play: async ({
    canvasElement
  }) => {
    const toggle = canvasElement.querySelector<HTMLElement>("[data-testid=compose-mode-toggle]");
    const frame = canvasElement.firstElementChild;
    if (!toggle || !frame) throw new Error("the toolbar is not mounted");
    const toggleBox = toggle.getBoundingClientRect();
    const frameBox = frame.getBoundingClientRect();
    await expect(toggleBox.right).toBeLessThanOrEqual(frameBox.right + 1);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  }
}`,...l.parameters?.docs?.source},description:{story:`At 390 the toggle stays reachable: the label is the last element in the
toolbar's DOM and is pinned outside anything that scrolls.`,...l.parameters?.docs?.description}}};const St=["Empty","WrittenNote","PastedTable","PasteHtml","PasteTextOnly","PastePlainRequested","PasteWithNothingInIt","CommandEnterSends","Narrow"];export{g as CommandEnterSends,p as Empty,l as Narrow,u as PasteHtml,i as PastePlainRequested,h as PasteTextOnly,c as PasteWithNothingInIt,s as PastedTable,d as WrittenNote,St as __namedExportsOrder,Pt as default};
