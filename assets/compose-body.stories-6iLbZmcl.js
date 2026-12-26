import{r as I,j as d}from"./iframe-CupnK-LR.js";import{d as J}from"./compose-language-VEsryxiM.js";import{ComposeBody as Y}from"./rich-text-DMLZCoy5.js";import"./preload-helper-PPVm8Dsz.js";import"./compose-mode-Cyb6Dg63.js";import"./compose-language-chip-D94I_7qu.js";import"./cn-9uPUWyqs.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./dropdown-menu-By3CdKIy.js";import"./chevron-right-oASp2gMu.js";import"./createLucideIcon-DFQQEYhr.js";import"./check-DbeHJhw9.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./DirectionContext-ABOZY7Yp.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./store-BXstjXp3.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";import"./compose-mode-toggle-PSEtHuH_.js";import"./confirm-prompt-Dk0pwYgk.js";import"./side-panel-BKVDYsmJ.js";import"./use-match-media-jCA04E1P.js";import"./notice-place-CvJ6_FIs.js";import"./RightPanel-BFk7Dsp0.js";import"./pane-CLwQT48q.js";import"./x-B7EjNfBT.js";import"./Sheet-KXT8gwS-.js";import"./DialogTitle-BkIqNdg-.js";import"./clamp-DyuOe9kr.js";import"./scrollable-CA3ZeeTv.js";import"./DialogRoot-CwcdkncA.js";import"./plain-text-editor-BOrIDfuK.js";import"./info-BZB0Kc5B.js";import"./rich-text-document-D72bevi7.js";import"./purify.es-BGCr_sdL.js";import"./alert-CUDljE4a.js";import"./rich-text-editor-BkKX38hB.js";import"./eye-off-DBU-6i9R.js";import"./roving-focus-BSMPKgQD.js";import"./skeleton-DjjuJm1k.js";import"./circle-alert-CZCU8PJ6.js";import"./loader-circle-CY2Txv76.js";import"./attachment-file-lxgUGUUR.js";import"./undo-2-RcCmT888.js";import"./input-DrBwMY7X.js";import"./useLabelableId-D3YjW1W8.js";const{expect:a,fn:V,screen:L,userEvent:n,waitFor:s,within:l}=__STORYBOOK_MODULE_TEST__,O=["<h2>Quarterly numbers</h2>","<p>Revenue is <strong>up</strong> on the quarter.</p>","<table><thead><tr><th>Region</th><th>Total</th></tr></thead>","<tbody><tr><td>EMEA</td><td>412</td></tr></tbody></table>"].join(""),F="<p>Thanks — that works.</p><p></p><p>See you then.</p>",X="<p>Please <u>read this</u> before Friday.</p>",M=["## Quarterly numbers","","| Region | Total |","| --- | --- |","| EMEA | 412 |"].join(`
`),B="<p>Beste Anna, de vergadering van donderdag gaat niet door. Ik stuur je morgen een nieuw voorstel voor de planning.</p>",Z="Beste Anna, de vergadering van donderdag gaat niet door. Ik stuur je morgen een nieuw voorstel.",$=["nl","en","de"],ee="<p></p><p>-- </p><p>Reader</p>",te=["Beste Anna, hierbij de planning voor volgende week zoals besproken tijdens de vergadering van donderdag.","","| Region | Total |","| --- | --- |","| EMEA | 412 |"].join(`
`),q=()=>{},ae=({initialHtml:e="",initialText:t="",startIn:o="rich",initialCaret:_,onConversionError:U,conversions:j,languages:W=$,quoted:P,width:G=680})=>{const[K,Q]=I.useState(o),[R,z]=I.useState();return d.jsxs("div",{style:{width:G},className:"flex h-[460px] flex-col overflow-auto rounded-md border border-border bg-background",children:[R&&d.jsxs("div",{role:"alert","data-testid":"compose-conversion-error",className:"border-b border-destructive/30 tint [--c:var(--fabric-bad)] px-3 py-2 text-xs",children:[d.jsx("p",{className:"font-medium text-destructive",children:R.title}),d.jsx("p",{className:"text-muted-foreground",children:R.detail})]}),d.jsx(Y,{mode:K,onModeChange:Q,initialHtml:e,initialText:t,initialCaret:_,onChange:q,onConversionError:D=>{z(D),U?.(D)},conversions:j,languages:W,onLanguageChange:q}),P&&d.jsx("blockquote",{"data-testid":"compose-quoted",lang:"fr",className:"border-l-2 border-border px-3 py-2 text-dense text-muted-foreground",children:P})]})},r=e=>{const t=e.querySelector("[data-testid=compose-language-chip]");if(!t)throw new Error("the language chip is not mounted");return t},xt={title:"Mail/Compose/Parts",component:ae,parameters:{layout:"centered",docs:{description:{component:"The mode switch as the compose window runs it: the toolbar control, the one\nwarning it raises, and the two surfaces it swaps between. The live\n`ComposeForm` adds the recipients, the autosave and the send around this."}}}},i=e=>{const t=e.querySelector("[data-testid=compose-mode-toggle]");if(!t)throw new Error("the mode toggle is not mounted");return t},c=e=>e.querySelector("[data-testid=compose-body-plain]"),S={name:"Rich, with formatting",args:{initialHtml:O}},p={tags:["!dev"],name:"A new message opens above the signature",args:{initialHtml:ee,initialCaret:"start"},play:async({canvasElement:e})=>{const t=e.querySelector("[data-testid=compose-body]");if(!t)throw new Error("the rich surface is not mounted");await s(async()=>{await a(t).toHaveFocus()}),await n.keyboard("Hoi Anna"),await s(async()=>{const o=t.textContent??"";await a(o).toContain("Hoi Anna"),await a(o.indexOf("Hoi Anna")).toBeLessThan(o.indexOf("Reader"))})}},u={tags:["!dev"],name:"Plain, wrapping at a phone's width",args:{startIn:"plain",initialText:te,width:390},play:async({canvasElement:e})=>{const t=c(e);if(!t)throw new Error("the plain surface is not mounted");await a(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth+1)}},C={name:"Plain, reopened from Markdown",args:{startIn:"plain",initialText:M}},m={tags:["!dev"],name:"The warning, cancelled",args:{initialHtml:O},play:async({canvasElement:e})=>{const t=i(e);await n.click(t);const o=l(document.body).getByRole("dialog");await a(o).toHaveTextContent("Switch to plain text?"),await a(o).toHaveTextContent("Formatting becomes Markdown. Bold keeps its asterisks, a table becomes rows of pipes, and that text is what the recipient gets. No formatted version is sent alongside it."),await a(t).toHaveAttribute("aria-pressed","false"),await n.click(l(o).getByRole("button",{name:"Cancel"})),await a(c(e)).toBeNull(),await a(e.querySelector("[data-testid=compose-body] table")).not.toBeNull(),await a(i(e)).toHaveFocus()}},N={tags:["!dev"],name:"The warning, confirmed",args:{initialHtml:O},play:async({canvasElement:e})=>{await n.click(i(e)),await n.click(l(l(document.body).getByRole("dialog")).getByRole("button",{name:"Switch to plain text"}));const t=c(e);if(!t)throw new Error("the plain surface did not arrive");await a(t.value).toContain("## Quarterly numbers"),await a(t.value).toContain("**up**"),await a(t.value).toContain("| EMEA | 412 |"),await a(e.querySelector("[aria-label='Bold (Ctrl+B)']")).toBeNull(),await a(i(e)).toHaveAttribute("aria-pressed","true"),await a(t).toHaveFocus(),await a(t.selectionStart).toBe(t.value.length)}},h={tags:["!dev"],name:"Plain paragraphs switch without asking",args:{initialHtml:F},play:async({canvasElement:e})=>{await n.click(i(e)),await a(l(document.body).queryByRole("dialog")).toBeNull();const t=c(e);if(!t)throw new Error("the plain surface did not arrive");await a(t.value).toContain("Thanks"),await a(t.value).toContain("See you then.")}},w={tags:["!dev"],name:"An underline alone still warns",args:{initialHtml:X},play:async({canvasElement:e})=>{await n.click(i(e)),await a(l(document.body).getByRole("dialog")).toHaveTextContent("Switch to plain text?")}},A={tags:["!dev"],name:"Markdown back to rich, without asking",args:{startIn:"plain",initialText:M},play:async({canvasElement:e})=>{await n.click(i(e)),await a(l(document.body).queryByRole("dialog")).toBeNull();const t=e.querySelector("[data-testid=compose-body]");if(!t)throw new Error("the rich surface did not arrive");await a(t.querySelector("h2")).not.toBeNull(),await a(t.querySelector("table td")).not.toBeNull()}},g={tags:["!dev"],name:"Prose with no Markdown in it",args:{startIn:"plain",initialText:`Thanks — that works.

I'll send the deck tomorrow.`},play:async({canvasElement:e})=>{await n.click(i(e));const t=e.querySelector("[data-testid=compose-body]");if(!t)throw new Error("the rich surface did not arrive");await a(t.querySelectorAll("p").length).toBe(2),await a(t.textContent).toContain("Thanks — that works."),await a(t.textContent).toContain("I'll send the deck tomorrow.")}},v={tags:["!dev"],name:"A conversion that came back empty",args:{startIn:"plain",initialText:"Everything I wrote this morning.",onConversionError:V(),conversions:{toPlain:e=>e.text,toRich:()=>""}},play:async({args:e,canvasElement:t})=>{await n.click(i(t)),await a(e.onConversionError).toHaveBeenCalledWith({outcome:"blocked",title:"Couldn't switch to rich text",detail:"The conversion came back empty, so your message is unchanged."}),await a(l(t).getByTestId("compose-conversion-error")).toHaveTextContent("Couldn't switch to rich text");const o=c(t);if(!o)throw new Error("the plain surface left");await a(o.value).toBe("Everything I wrote this morning."),await a(i(t)).toHaveAttribute("aria-pressed","true")}},y={tags:["!dev"],name:"Shift+Tab from the body reaches it",args:{initialHtml:F},play:async({canvasElement:e})=>{const t=e.querySelector("[data-testid=compose-body]");if(!t)throw new Error("the rich surface is not mounted");await n.click(t),await n.tab({shift:!0}),await a(i(e)).toHaveFocus(),await n.keyboard("{Enter}"),await a(c(e)).not.toBeNull()}},f={tags:["!dev"],name:"Dutch prose sets the chip",args:{initialHtml:B},play:async({canvasElement:e})=>{await s(async()=>{await a(r(e)).toHaveTextContent("NL")}),await a(e.querySelector("[data-testid=compose-body]")).toHaveAttribute("lang","nl")}},b={tags:["!dev"],name:"Dutch on an English browser, nothing configured",args:{initialHtml:B,languages:J(["en-US","en"],["en","en-GB","nl"])},play:async({canvasElement:e})=>{await s(async()=>{await a(r(e)).toHaveTextContent("NL")}),await a(e.querySelector("[data-testid=compose-body]")).toHaveAttribute("lang","nl")}},x={tags:["!dev"],name:"Nine characters hold the default",args:{startIn:"plain"},play:async({canvasElement:e})=>{const t=c(e);if(!t)throw new Error("the plain surface is not mounted");await n.click(t),await n.keyboard("Hi Sophie"),await new Promise(o=>setTimeout(o,800)),await a(r(e)).toHaveTextContent("NL")}},E={tags:["!dev"],name:"A picked language survives more typing",args:{startIn:"plain"},play:async({canvasElement:e})=>{const t=c(e);if(!t)throw new Error("the plain surface is not mounted");await n.click(t),await n.keyboard(Z),await s(async()=>{await a(r(e)).toHaveTextContent("NL")}),await n.click(r(e)),await n.click(await L.findByRole("menuitemradio",{name:/English/})),await a(r(e)).toHaveTextContent("EN"),await n.click(t),await n.keyboard(" Groetjes, Reader."),await new Promise(o=>setTimeout(o,800)),await a(r(e)).toHaveTextContent("EN"),await a(t).toHaveAttribute("lang","en")}},T={tags:["!dev"],name:"Shift+Tab twice reaches the chip",args:{initialHtml:"<p>Hoi.</p>"},play:async({canvasElement:e})=>{const t=e.querySelector("[data-testid=compose-body]");if(!t)throw new Error("the rich surface is not mounted");await n.click(t),await n.tab({shift:!0}),await a(i(e)).toHaveFocus(),await n.tab({shift:!0}),await a(r(e)).toHaveFocus(),await n.keyboard("{Enter}"),await s(()=>a(L.getByRole("menuitemradio",{name:/Nederlands/})).toHaveFocus()),await n.keyboard("{ArrowDown}{Enter}"),await a(r(e)).toHaveTextContent("EN"),await s(()=>a(r(e)).toHaveFocus()),await a(t).toHaveAttribute("lang","en")}},k={tags:["!dev"],name:"Plain text keeps the same language",args:{initialHtml:B},play:async({canvasElement:e})=>{await s(async()=>{await a(r(e)).toHaveTextContent("NL")}),await n.click(i(e));const t=c(e);if(!t)throw new Error("the plain surface did not arrive");await a(t).toHaveAttribute("lang","nl"),await a(r(e)).toHaveTextContent("NL")}},H={tags:["!dev"],name:"A French quote under a Dutch reply",args:{initialHtml:B,quoted:"Bonjour, je vous confirme que la réunion de jeudi est annulée. Je vous propose de la reporter à la semaine prochaine."},play:async({canvasElement:e})=>{await s(async()=>{await a(r(e)).toHaveTextContent("NL")}),await a(e.querySelector("[data-testid=compose-body]")).toHaveAttribute("lang","nl")}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "Rich, with formatting",
  args: {
    initialHtml: RICH_DOCUMENT
  }
}`,...S.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "A new message opens above the signature",
  args: {
    initialHtml: SIGNED_DOCUMENT,
    initialCaret: "start"
  },
  play: async ({
    canvasElement
  }) => {
    const editable = canvasElement.querySelector<HTMLElement>("[data-testid=compose-body]");
    if (!editable) throw new Error("the rich surface is not mounted");
    await waitFor(async () => {
      await expect(editable).toHaveFocus();
    });
    await userEvent.keyboard("Hoi Anna");
    await waitFor(async () => {
      const text = editable.textContent ?? "";
      await expect(text).toContain("Hoi Anna");
      await expect(text.indexOf("Hoi Anna")).toBeLessThan(text.indexOf("Reader"));
    });
  }
}`,...p.parameters?.docs?.source},description:{story:`A new message opens above its signature. The caret used to land at the end of
the document, which on any account that has one put the first keystroke under
the sign-off.`,...p.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Plain, wrapping at a phone's width",
  args: {
    startIn: "plain",
    initialText: LONG_PLAIN_PROSE,
    width: 390
  },
  play: async ({
    canvasElement
  }) => {
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface is not mounted");
    // A pixel of tolerance: sub-pixel layout rounding, not a scrollbar.
    await expect(textarea.scrollWidth).toBeLessThanOrEqual(textarea.clientWidth + 1);
  }
}`,...u.parameters?.docs?.source},description:{story:`Plain prose wraps. A message whose every paragraph ran off the right edge
could not be read back at all, which is the worse of the two failures at 390 —
a pipe table wider than the surface is the one that gives.`,...u.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "Plain, reopened from Markdown",
  args: {
    startIn: "plain",
    initialText: PLAIN_MARKDOWN
  }
}`,...C.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "The warning, cancelled",
  args: {
    initialHtml: RICH_DOCUMENT
  },
  play: async ({
    canvasElement
  }) => {
    const toggle = toggleOf(canvasElement);
    await userEvent.click(toggle);
    const dialog = within(document.body).getByRole("dialog");
    await expect(dialog).toHaveTextContent("Switch to plain text?");
    await expect(dialog).toHaveTextContent("Formatting becomes Markdown. Bold keeps its asterisks, a table becomes rows of pipes, and that text is what the recipient gets. No formatted version is sent alongside it.");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(within(dialog).getByRole("button", {
      name: "Cancel"
    }));
    await expect(plainSurface(canvasElement)).toBeNull();
    await expect(canvasElement.querySelector("[data-testid=compose-body] table")).not.toBeNull();
    await expect(toggleOf(canvasElement)).toHaveFocus();
  }
}`,...m.parameters?.docs?.source},description:{story:"Cancel changes nothing: the mode stays rich, the document is untouched, and\nfocus comes back to the control that was pressed. `aria-pressed` never flips\noptimistically.",...m.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "The warning, confirmed",
  args: {
    initialHtml: RICH_DOCUMENT
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(toggleOf(canvasElement));
    await userEvent.click(within(within(document.body).getByRole("dialog")).getByRole("button", {
      name: "Switch to plain text"
    }));
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface did not arrive");
    await expect(textarea.value).toContain("## Quarterly numbers");
    await expect(textarea.value).toContain("**up**");
    await expect(textarea.value).toContain("| EMEA | 412 |");

    // The formatting buttons leave with the rich surface.
    await expect(canvasElement.querySelector("[aria-label='Bold (Ctrl+B)']")).toBeNull();
    await expect(toggleOf(canvasElement)).toHaveAttribute("aria-pressed", "true");
    await expect(textarea).toHaveFocus();
    await expect(textarea.selectionStart).toBe(textarea.value.length);
  }
}`,...N.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Plain paragraphs switch without asking",
  args: {
    initialHtml: PLAIN_PARAGRAPHS
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(toggleOf(canvasElement));
    await expect(within(document.body).queryByRole("dialog")).toBeNull();
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface did not arrive");
    await expect(textarea.value).toContain("Thanks");
    await expect(textarea.value).toContain("See you then.");
  }
}`,...h.parameters?.docs?.source},description:{story:"Nothing but paragraphs and a blank line: switching changes nothing, so nothing is asked.",...h.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "An underline alone still warns",
  args: {
    initialHtml: UNDERLINED
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(toggleOf(canvasElement));
    await expect(within(document.body).getByRole("dialog")).toHaveTextContent("Switch to plain text?");
  }
}`,...w.parameters?.docs?.source},description:{story:`An underlined word exports identical to its own characters, so a comparison
of the two strings would switch in silence and destroy it. The rule reads the
document instead.`,...w.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Markdown back to rich, without asking",
  args: {
    startIn: "plain",
    initialText: PLAIN_MARKDOWN
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(toggleOf(canvasElement));
    await expect(within(document.body).queryByRole("dialog")).toBeNull();
    const editable = canvasElement.querySelector("[data-testid=compose-body]");
    if (!editable) throw new Error("the rich surface did not arrive");
    await expect(editable.querySelector("h2")).not.toBeNull();
    await expect(editable.querySelector("table td")).not.toBeNull();
  }
}`,...A.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Prose with no Markdown in it",
  args: {
    startIn: "plain",
    initialText: "Thanks — that works.\\n\\nI'll send the deck tomorrow."
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(toggleOf(canvasElement));
    const editable = canvasElement.querySelector("[data-testid=compose-body]");
    if (!editable) throw new Error("the rich surface did not arrive");
    await expect(editable.querySelectorAll("p").length).toBe(2);
    await expect(editable.textContent).toContain("Thanks — that works.");
    await expect(editable.textContent).toContain("I'll send the deck tomorrow.");
  }
}`,...g.parameters?.docs?.source},description:{story:"Switching an ordinary note to rich must not reflow it.",...g.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "A conversion that came back empty",
  args: {
    startIn: "plain",
    initialText: "Everything I wrote this morning.",
    onConversionError: fn(),
    conversions: {
      toPlain: value => value.text,
      toRich: () => ""
    }
  },
  play: async ({
    args,
    canvasElement
  }) => {
    await userEvent.click(toggleOf(canvasElement));
    await expect(args.onConversionError).toHaveBeenCalledWith({
      outcome: "blocked",
      title: "Couldn't switch to rich text",
      detail: "The conversion came back empty, so your message is unchanged."
    });
    await expect(within(canvasElement).getByTestId("compose-conversion-error")).toHaveTextContent("Couldn't switch to rich text");
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface left");
    await expect(textarea.value).toBe("Everything I wrote this morning.");
    await expect(toggleOf(canvasElement)).toHaveAttribute("aria-pressed", "true");
  }
}`,...v.parameters?.docs?.source},description:{story:`A conversion that would blank a written message does not happen: autosave
would persist the empty body a moment later and the draft would be gone with
nothing said.`,...v.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Shift+Tab from the body reaches it",
  args: {
    initialHtml: PLAIN_PARAGRAPHS
  },
  play: async ({
    canvasElement
  }) => {
    const editable = canvasElement.querySelector<HTMLElement>("[data-testid=compose-body]");
    if (!editable) throw new Error("the rich surface is not mounted");
    await userEvent.click(editable);
    await userEvent.tab({
      shift: true
    });
    await expect(toggleOf(canvasElement)).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(plainSurface(canvasElement)).not.toBeNull();
  }
}`,...y.parameters?.docs?.source},description:{story:"One Shift+Tab out of the body reaches the toggle, and Enter acts.",...y.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Dutch prose sets the chip",
  args: {
    initialHtml: DUTCH_DOCUMENT
  },
  play: async ({
    canvasElement
  }) => {
    await waitFor(async () => {
      await expect(chipOf(canvasElement)).toHaveTextContent("NL");
    });
    await expect(canvasElement.querySelector("[data-testid=compose-body]")).toHaveAttribute("lang", "nl");
  }
}`,...f.parameters?.docs?.source},description:{story:`Detection runs over the body against the account's own languages and writes
the result onto the writing surface. Firefox picks a dictionary from that tag
among the ones the user installed; Chrome and Safari ignore it, and nothing
here says otherwise.`,...f.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Dutch on an English browser, nothing configured",
  args: {
    initialHtml: DUTCH_DOCUMENT,
    languages: defaultComposeLanguages(["en-US", "en"], ["en", "en-GB", "nl"])
  },
  play: async ({
    canvasElement
  }) => {
    await waitFor(async () => {
      await expect(chipOf(canvasElement)).toHaveTextContent("NL");
    });
    await expect(canvasElement.querySelector("[data-testid=compose-body]")).toHaveAttribute("lang", "nl");
  }
}`,...b.parameters?.docs?.source},description:{story:`The account that has never opened the language setting, read on an English
browser. Its candidate set is the browser's answer and the dictionaries this
build carries — a set of one would be detection switched off, and a Dutch
message would keep the English tag and the English underlines.`,...b.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Nine characters hold the default",
  args: {
    startIn: "plain"
  },
  play: async ({
    canvasElement
  }) => {
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface is not mounted");
    await userEvent.click(textarea);
    await userEvent.keyboard("Hi Sophie");
    await new Promise(resolve => setTimeout(resolve, 800));
    await expect(chipOf(canvasElement)).toHaveTextContent("NL");
  }
}`,...x.parameters?.docs?.source},description:{story:"Under twenty characters detection is a coin toss, so the account default stands.",...x.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "A picked language survives more typing",
  args: {
    startIn: "plain"
  },
  play: async ({
    canvasElement
  }) => {
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface is not mounted");
    await userEvent.click(textarea);
    await userEvent.keyboard(DUTCH_PROSE);
    await waitFor(async () => {
      await expect(chipOf(canvasElement)).toHaveTextContent("NL");
    });
    await userEvent.click(chipOf(canvasElement));
    await userEvent.click(await screen.findByRole("menuitemradio", {
      name: /English/
    }));
    await expect(chipOf(canvasElement)).toHaveTextContent("EN");
    await userEvent.click(textarea);
    await userEvent.keyboard(" Groetjes, Reader.");
    await new Promise(resolve => setTimeout(resolve, 800));
    await expect(chipOf(canvasElement)).toHaveTextContent("EN");
    await expect(textarea).toHaveAttribute("lang", "en");
  }
}`,...E.parameters?.docs?.source},description:{story:`The first manual pick freezes the language for the rest of the message.
Detection does not argue with a choice the user made — a tag that moved back
under the caret would be a control that undoes itself.`,...E.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Shift+Tab twice reaches the chip",
  // Short enough that detection declines, so the chip is on the account
  // default and the arrow key below has a known row to move off.
  args: {
    initialHtml: "<p>Hoi.</p>"
  },
  play: async ({
    canvasElement
  }) => {
    const editable = canvasElement.querySelector<HTMLElement>("[data-testid=compose-body]");
    if (!editable) throw new Error("the rich surface is not mounted");
    await userEvent.click(editable);
    await userEvent.tab({
      shift: true
    });
    await expect(toggleOf(canvasElement)).toHaveFocus();
    await userEvent.tab({
      shift: true
    });
    await expect(chipOf(canvasElement)).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitemradio", {
      name: /Nederlands/
    })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(chipOf(canvasElement)).toHaveTextContent("EN");
    await waitFor(() => expect(chipOf(canvasElement)).toHaveFocus());
    await expect(editable).toHaveAttribute("lang", "en");
  }
}`,...T.parameters?.docs?.source},description:{story:`Two Shift+Tabs out of the body reach the chip — one still reaches the mode
toggle, where #673 put it. The menu takes focus as it opens and hands it back
to the chip on a pick, so the keyboard never lands somewhere it cannot leave.`,...T.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Plain text keeps the same language",
  args: {
    initialHtml: DUTCH_DOCUMENT
  },
  play: async ({
    canvasElement
  }) => {
    await waitFor(async () => {
      await expect(chipOf(canvasElement)).toHaveTextContent("NL");
    });
    await userEvent.click(toggleOf(canvasElement));
    const textarea = plainSurface(canvasElement);
    if (!textarea) throw new Error("the plain surface did not arrive");
    await expect(textarea).toHaveAttribute("lang", "nl");
    await expect(chipOf(canvasElement)).toHaveTextContent("NL");
  }
}`,...k.parameters?.docs?.source},description:{story:"The tag follows the message across the mode switch, onto whichever surface is up.",...k.parameters?.docs?.description}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "A French quote under a Dutch reply",
  args: {
    initialHtml: DUTCH_DOCUMENT,
    quoted: "Bonjour, je vous confirme que la réunion de jeudi est annulée. Je vous propose de la reporter à la semaine prochaine."
  },
  play: async ({
    canvasElement
  }) => {
    await waitFor(async () => {
      await expect(chipOf(canvasElement)).toHaveTextContent("NL");
    });
    await expect(canvasElement.querySelector("[data-testid=compose-body]")).toHaveAttribute("lang", "nl");
  }
}`,...H.parameters?.docs?.source},description:{story:`The quoted block a reply is written above is somebody else's text. It lives
outside the editor, so detection never sees it and a French thread answered
in Dutch is tagged Dutch.`,...H.parameters?.docs?.description}}};const Et=["RichDocument","OpensAboveTheSignature","PlainProseWraps","PlainDraft","WarningCancelled","WarningConfirmed","PlainProseSwitchesSilently","UnderlineStillWarns","PlainToRich","PlainProseToRich","ConversionCameBackEmpty","ReachableFromTheBody","DutchIsDetected","UnconfiguredAccountStillReadsDutch","TooShortHoldsTheDefault","ManualPickSticks","ChipFromTheKeyboard","PlainSurfaceCarriesTheLanguage","QuotedTextIsNotRead"];export{T as ChipFromTheKeyboard,v as ConversionCameBackEmpty,f as DutchIsDetected,E as ManualPickSticks,p as OpensAboveTheSignature,C as PlainDraft,h as PlainProseSwitchesSilently,g as PlainProseToRich,u as PlainProseWraps,k as PlainSurfaceCarriesTheLanguage,A as PlainToRich,H as QuotedTextIsNotRead,y as ReachableFromTheBody,S as RichDocument,x as TooShortHoldsTheDefault,b as UnconfiguredAccountStillReadsDutch,w as UnderlineStillWarns,m as WarningCancelled,N as WarningConfirmed,Et as __namedExportsOrder,xt as default};
