import{r as f,j as w}from"./iframe-CupnK-LR.js";import{C as H}from"./compose-language-chip-D94I_7qu.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./compose-language-VEsryxiM.js";import"./overlay-scope-CKKTfPOi.js";import"./layout-breakpoints-BWoFgwen.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./dropdown-menu-By3CdKIy.js";import"./chevron-right-oASp2gMu.js";import"./createLucideIcon-DFQQEYhr.js";import"./check-DbeHJhw9.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./useBaseUiId-C9QItP5R.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./reason-parts-FpouY41m.js";import"./with-selector-CL8YL9tX.js";import"./DirectionContext-ABOZY7Yp.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./useValueChanged-CsFUmF2L.js";import"./getHighlightReason-ot-jRl5L.js";import"./store-BXstjXp3.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./safePolygon-DR6j7AzV.js";import"./useCompositeItem-B0qzefNb.js";import"./usePopupHandleStore-CBeZlPoY.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./ToolbarRootContext-DDZwDPeM.js";import"./composite-f_NqReR6.js";import"./useControlled-B6t5pF-q.js";const{expect:a,screen:n,userEvent:x,waitFor:h,within:l}=__STORYBOOK_MODULE_TEST__,C=["nl","en","de"],d="Chrome checks every language you add under Settings, then Languages. Adding one there checks it alongside the others.",v="macOS decides this under Keyboard, then Text Input, then Spelling. Automatic by Language covers every language enabled there.",E="Firefox uses this setting. Right-click the message to add a dictionary for it.",b=({initial:e="nl",source:t="account",helpText:c})=>{const[y,T]=f.useState(e);return w.jsx("div",{className:"flex w-[360px] justify-end rounded-md border border-border bg-background p-2",children:w.jsx(H,{language:y,languages:C,source:y===e?t:"manual",onSelect:T,helpText:c})})},le={title:"Mail/Compose/Parts",component:b,parameters:{layout:"centered",docs:{description:{component:`The language control at the right of the compose toolbar. Two letters, the
language in full to a screen reader, and a menu of the account's languages
over one sentence naming the browser setting that actually fixes spelling.

The sentence is the only part of this feature that fixes anything for a
Chrome or Safari user, and it says whose setting it is.`}}}},o={tags:["!dev"],name:"Detected — a message in another language",args:{initial:"de",source:"detected"},play:async({canvasElement:e})=>{const t=l(e).getByTestId("compose-language-chip");await a(t).toHaveAttribute("data-language-source","detected"),await a(t.getAttribute("aria-label")).toContain("detected from what you wrote")}},p={tags:["!dev"],name:"Chosen — detection stops for this message",args:{initial:"de",source:"manual"},play:async({canvasElement:e})=>{const t=l(e).getByTestId("compose-language-chip");await a(t).toHaveAttribute("data-language-source","manual"),await a(t.getAttribute("aria-label")).toContain("chosen for this message")}},i=async e=>{await x.click(l(e).getByRole("button",{name:/^Message language:/}))},m={tags:["!dev"],name:"Open, on Chrome",args:{helpText:d},play:async({canvasElement:e})=>{await i(e),await a(await n.findByTestId("compose-language-help")).toHaveTextContent(d)}},u={tags:["!dev"],name:"Open, on Safari",args:{helpText:v},play:async({canvasElement:e})=>{await i(e),await a(await n.findByTestId("compose-language-help")).toHaveTextContent(v)}},g={tags:["!dev"],name:"Open, on Firefox",args:{helpText:E},play:async({canvasElement:e})=>{await i(e),await a(await n.findByTestId("compose-language-help")).toHaveTextContent(E)}},s={tags:["!dev"],name:"The current language is checked",args:{initial:"de",helpText:d},play:async({canvasElement:e})=>{await i(e),await a(await n.findByRole("menuitemradio",{name:/Deutsch/})).toHaveAttribute("aria-checked","true"),await a(n.getByRole("menuitemradio",{name:/Nederlands/})).toHaveAttribute("aria-checked","false")}},r={tags:["!dev"],name:"Escape closes and returns focus",args:{helpText:d},play:async({canvasElement:e})=>{await i(e);const t=await n.findByTestId("compose-language-menu");await h(()=>a(t.contains(document.activeElement)).toBe(!0)),await x.keyboard("{Escape}"),await h(()=>a(n.queryByTestId("compose-language-menu")).toBeNull());const c=l(e).getByRole("button",{name:/^Message language:/});await h(()=>a(c).toHaveFocus()),await a(c).toHaveTextContent("NL")}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Detected — a message in another language",
  args: {
    initial: "de",
    source: "detected"
  },
  play: async ({
    canvasElement
  }) => {
    const chip = within(canvasElement).getByTestId("compose-language-chip");
    await expect(chip).toHaveAttribute("data-language-source", "detected");
    await expect(chip.getAttribute("aria-label")).toContain("detected from what you wrote");
  }
}`,...o.parameters?.docs?.source},description:{story:`The control changes under the user while they type, so the value alone does
not say where it came from. The tint marks a message that is not going out in
the account's own language, and the accessible name says whether the tag was
guessed, chosen or inherited.`,...o.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Chosen — detection stops for this message",
  args: {
    initial: "de",
    source: "manual"
  },
  play: async ({
    canvasElement
  }) => {
    const chip = within(canvasElement).getByTestId("compose-language-chip");
    await expect(chip).toHaveAttribute("data-language-source", "manual");
    await expect(chip.getAttribute("aria-label")).toContain("chosen for this message");
  }
}`,...p.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Open, on Chrome",
  args: {
    helpText: CHROME_HELP
  },
  play: async ({
    canvasElement
  }) => {
    await openMenu(canvasElement);
    await expect(await screen.findByTestId("compose-language-help")).toHaveTextContent(CHROME_HELP);
  }
}`,...m.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Open, on Safari",
  args: {
    helpText: SAFARI_HELP
  },
  play: async ({
    canvasElement
  }) => {
    await openMenu(canvasElement);
    await expect(await screen.findByTestId("compose-language-help")).toHaveTextContent(SAFARI_HELP);
  }
}`,...u.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Open, on Firefox",
  args: {
    helpText: FIREFOX_HELP
  },
  play: async ({
    canvasElement
  }) => {
    await openMenu(canvasElement);
    await expect(await screen.findByTestId("compose-language-help")).toHaveTextContent(FIREFOX_HELP);
  }
}`,...g.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "The current language is checked",
  args: {
    initial: "de",
    helpText: CHROME_HELP
  },
  play: async ({
    canvasElement
  }) => {
    await openMenu(canvasElement);
    await expect(await screen.findByRole("menuitemradio", {
      name: /Deutsch/
    })).toHaveAttribute("aria-checked", "true");
    await expect(screen.getByRole("menuitemradio", {
      name: /Nederlands/
    })).toHaveAttribute("aria-checked", "false");
  }
}`,...s.parameters?.docs?.source},description:{story:"Each row is a radio: the current language is the checked one, and every row\ncarries its own `lang`, so a screen reader reads `Nederlands` in Dutch rather\nthan sounding it out in the reader's own voice.",...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Escape closes and returns focus",
  args: {
    helpText: CHROME_HELP
  },
  play: async ({
    canvasElement
  }) => {
    await openMenu(canvasElement);
    const menu = await screen.findByTestId("compose-language-menu");
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByTestId("compose-language-menu")).toBeNull());
    const chip = within(canvasElement).getByRole("button", {
      name: /^Message language:/
    });
    await waitFor(() => expect(chip).toHaveFocus());
    await expect(chip).toHaveTextContent("NL");
  }
}`,...r.parameters?.docs?.source},description:{story:"Escape leaves without changing anything, and hands focus back to the chip.",...r.parameters?.docs?.description}}};const he=["NotTheAccountLanguage","ChosenByHand","MenuOnChrome","MenuOnSafari","MenuOnFirefox","MenuMarksTheCurrentLanguage","EscapeReturnsFocus"];export{p as ChosenByHand,r as EscapeReturnsFocus,s as MenuMarksTheCurrentLanguage,m as MenuOnChrome,g as MenuOnFirefox,u as MenuOnSafari,o as NotTheAccountLanguage,he as __namedExportsOrder,le as default};
