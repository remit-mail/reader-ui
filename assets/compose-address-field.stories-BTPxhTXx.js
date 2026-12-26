import{j as s,r}from"./iframe-CupnK-LR.js";import{C as k}from"./compose-address-field-rqJ6vObj.js";import"./preload-helper-PPVm8Dsz.js";import"./x-B7EjNfBT.js";import"./createLucideIcon-DFQQEYhr.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./suggest-combobox-BsxWuywc.js";import"./combobox-DLSHeyDg.js";import"./input-group-BMNfQXvW.js";import"./input-DrBwMY7X.js";import"./useTimeout-CWJpFayL.js";import"./useOnMount-DoZn18M5.js";import"./useLabelableId-D3YjW1W8.js";import"./useBaseUiId-C9QItP5R.js";import"./useValueChanged-CsFUmF2L.js";import"./reason-parts-FpouY41m.js";import"./check-DbeHJhw9.js";import"./chevron-down-O21KVgeM.js";import"./useControlled-B6t5pF-q.js";import"./ItemIndicator-BC0-MIHU.js";import"./FloatingRootStore-DIWVuHBm.js";import"./useTransitionStatus-CWLIKhNz.js";import"./index-DTJy1kls.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-DfJs4YWh.js";import"./with-selector-CL8YL9tX.js";import"./getHighlightReason-ot-jRl5L.js";import"./stringifyLocale-BMPUsiav.js";import"./useOpenInteractionType-gEQnyO5d.js";import"./scrollable-CA3ZeeTv.js";import"./DirectionContext-ABOZY7Yp.js";import"./getPseudoElementBounds-D98HxnQR.js";import"./useScrollLock-DoaUIQ7f.js";import"./CompositeList-CKemDRWv.js";import"./inertValue-C8JTnffY.js";import"./usePositioner-JS2Owmnx.js";import"./label-DSnGA6Fc.js";const{expect:n,screen:R,userEvent:a,waitFor:F,within:i}=__STORYBOOK_MODULE_TEST__,P=[{email:"ada@northwind.example",displayName:"Ada Fennimore"},{email:"grace@northwind.example",displayName:"Grace Tollmere"},{email:"ops@northwind.example"}],ke={title:"Mail/Compose/Parts",component:k,parameters:{layout:"padded",docs:{description:{component:`Recipients as chips, with a typeahead over the addresses the account already
knows. Nothing here fetches: the app hands the candidates in and is told what
has been typed, which is what makes the empty-result story below the same
component the app renders.`}}}},T=({initial:t=[],candidates:e=P,label:o="To"})=>{const[c,d]=r.useState(t),[p,I]=r.useState(""),B=e.filter(l=>`${l.displayName??""} ${l.email}`.toLowerCase().includes(p.toLowerCase()));return s.jsx("div",{className:"w-[520px]",children:s.jsx(k,{label:o,addresses:c,onChange:d,placeholder:"Recipients",suggestions:p.length>=2?B:[],onQueryChange:I})})},E={tags:["!dev"],render:()=>s.jsx(T,{}),play:async({canvasElement:t})=>{const e=i(t).getByLabelText("To:");await a.type(e,"ada");const o=await R.findByRole("listbox");await F(()=>n(i(o).getByText("Ada Fennimore")).toBeVisible()),await a.click(i(o).getByText("Ada Fennimore")),await n(i(t).getByText("Ada Fennimore")).toBeInTheDocument()}},u={tags:["!dev"],render:()=>s.jsx(T,{candidates:[]}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await a.type(o,"someone@elsewhere.example{enter}"),await n(R.queryByRole("listbox")).not.toBeInTheDocument(),await n(e.getByText("someone@elsewhere.example")).toBeVisible()}},h={tags:["!dev"],render:()=>s.jsx(T,{candidates:[]}),play:async({canvasElement:t})=>{const e=i(t).getByLabelText("To:");await a.type(e,"not-an-address{enter}"),await n(e).toHaveValue("not-an-address")}},j="Add a To address before sending.",V=t=>`To holds "${t}", which is not an address.`,g=({initial:t=[]})=>{const[e,o]=r.useState(t),[c,d]=r.useState({entries:[],unparsed:""}),[p,I]=r.useState(void 0),[B,l]=r.useState(void 0),H=r.useRef(null),L=(m,b)=>{if(m.trim())return V(m.trim());if(b===0)return j};return s.jsxs("div",{className:"w-[520px]",children:[s.jsx(k,{label:"To",addresses:e,onChange:o,placeholder:"Recipients",onPendingChange:d,ref:H}),s.jsx("button",{type:"button",onClick:()=>{const m=L(c.unparsed,e.length+c.entries.length);if(m!==void 0){l(m);return}const b=H.current?.commitPending(),C=b?.addresses??e,N=L(b?.unparsed??"",C.length);if(N!==void 0){l(N);return}I(C.map(D=>D.email))},children:"Send"}),p!==void 0&&s.jsx("p",{"data-testid":"sent-to",children:p.join(", ")}),B!==void 0&&s.jsx("p",{"data-testid":"refusal",children:B})]})},S={tags:["!dev"],render:()=>s.jsx(g,{}),play:async({canvasElement:t})=>{const e=i(t);await a.type(e.getByLabelText("To:"),"typed@northwind.example"),await a.click(e.getByRole("button",{name:"Send"})),await n(e.getByTestId("sent-to")).toHaveTextContent("typed@northwind.example"),await n(e.queryByTestId("refusal")).not.toBeInTheDocument()}},y={tags:["!dev"],render:()=>s.jsx(g,{}),play:async({canvasElement:t})=>{const e=i(t);await a.click(e.getByRole("button",{name:"Send"})),await n(e.getByTestId("refusal")).toHaveTextContent(j)}},A={tags:["!dev"],render:()=>s.jsx(g,{initial:[{email:"chipped@northwind.example"}]}),play:async({canvasElement:t})=>{const e=i(t);await a.type(e.getByLabelText("To:"),"typed@northwind.example"),await a.click(e.getByRole("button",{name:"Send"})),await n(e.getByTestId("sent-to")).toHaveTextContent("chipped@northwind.example, typed@northwind.example")}},w={tags:["!dev"],render:()=>s.jsx(g,{}),play:async({canvasElement:t})=>{const e=i(t);await a.click(e.getByLabelText("To:")),await a.paste("alice@northwind.example, bob@northwind.example"),await a.click(e.getByRole("button",{name:"Send"})),await n(e.getByTestId("sent-to")).toHaveTextContent("alice@northwind.example, bob@northwind.example")}},v={tags:["!dev"],render:()=>s.jsx(g,{initial:[{email:"chipped@northwind.example"}]}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await a.type(o,"alice@northwind"),await a.click(e.getByRole("button",{name:"Send"})),await n(e.getByTestId("refusal")).toHaveTextContent(V("alice@northwind")),await n(e.queryByTestId("sent-to")).not.toBeInTheDocument(),await n(o).toHaveValue("alice@northwind")}},q=[{email:"beta@northwind.example",displayName:"Beta Team"},{email:"a@northwind.example.org",displayName:"Alpha Team"}],x={tags:["!dev"],render:()=>s.jsx(T,{candidates:q}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await a.type(o,"a@northwind.example");const c=await R.findByRole("listbox");await a.click(i(c).getByText("Beta Team")),await n(e.getByText("Beta Team")).toBeVisible(),await n(o).toHaveValue(""),await new Promise(d=>setTimeout(d,400)),await n(e.getAllByRole("button",{name:/^Remove /})).toHaveLength(1),await n(e.queryByText("a@northwind.example")).not.toBeInTheDocument()}},f={tags:["!dev"],render:()=>s.jsx(T,{initial:[{email:"ada@northwind.example",displayName:"Ada Fennimore"},{email:"ops@northwind.example"}]}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await a.click(o),await a.keyboard("{Backspace}"),await F(()=>n(e.queryByText("ops@northwind.example")).not.toBeInTheDocument()),await n(e.getByText("Ada Fennimore")).toBeVisible()}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness />,
  play: async ({
    canvasElement
  }) => {
    const input = within(canvasElement).getByLabelText("To:");
    await userEvent.type(input, "ada");
    const list = await screen.findByRole("listbox");
    await waitFor(() => expect(within(list).getByText("Ada Fennimore")).toBeVisible());
    await userEvent.click(within(list).getByText("Ada Fennimore"));
    await expect(within(canvasElement).getByText("Ada Fennimore")).toBeInTheDocument();
  }
}`,...E.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness candidates={[]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("To:");
    await userEvent.type(input, "someone@elsewhere.example{enter}");
    await expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await expect(canvas.getByText("someone@elsewhere.example")).toBeVisible();
  }
}`,...u.parameters?.docs?.source},description:{story:`Nothing matches. The field stays a plain text field — an address the account
has never written to is still a valid address, and typing it out is the
normal case, not a failure.`,...u.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness candidates={[]} />,
  play: async ({
    canvasElement
  }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>("To:");
    await userEvent.type(input, "not-an-address{enter}");
    await expect(input).toHaveValue("not-an-address");
  }
}`,...h.parameters?.docs?.source},description:{story:"What is not an address stays in the field rather than becoming a chip.",...h.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <SendHarness />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("To:"), "typed@northwind.example");
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(canvas.getByTestId("sent-to")).toHaveTextContent("typed@northwind.example");
    await expect(canvas.queryByTestId("refusal")).not.toBeInTheDocument();
  }
}`,...S.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <SendHarness />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(canvas.getByTestId("refusal")).toHaveTextContent(NO_RECIPIENT_REFUSAL);
  }
}`,...y.parameters?.docs?.source},description:{story:"With nothing typed and no chip there is nothing to send to, and it says so.",...y.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <SendHarness initial={[{
    email: "chipped@northwind.example"
  }]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("To:"), "typed@northwind.example");
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(canvas.getByTestId("sent-to")).toHaveTextContent("chipped@northwind.example, typed@northwind.example");
  }
}`,...A.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <SendHarness />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText("To:"));
    await userEvent.paste("alice@northwind.example, bob@northwind.example");
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(canvas.getByTestId("sent-to")).toHaveTextContent("alice@northwind.example, bob@northwind.example");
  }
}`,...w.parameters?.docs?.source},description:{story:"A pasted list arrives in one onChange and never sees the comma keydown.",...w.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <SendHarness initial={[{
    email: "chipped@northwind.example"
  }]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText<HTMLInputElement>("To:");
    await userEvent.type(input, "alice@northwind");
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(canvas.getByTestId("refusal")).toHaveTextContent(notAnAddress("alice@northwind"));
    await expect(canvas.queryByTestId("sent-to")).not.toBeInTheDocument();
    await expect(input).toHaveValue("alice@northwind");
  }
}`,...v.parameters?.docs?.source},description:{story:`Text that is not an address stops the send and is quoted back. Going ahead
would deliver the message to everyone but the person that text was for, and
the composer closing on it would take the text away unread.`,...v.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness candidates={NEARBY} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText<HTMLInputElement>("To:");
    await userEvent.type(input, "a@northwind.example");
    const list = await screen.findByRole("listbox");
    await userEvent.click(within(list).getByText("Beta Team"));
    await expect(canvas.getByText("Beta Team")).toBeVisible();
    await expect(input).toHaveValue("");

    // Past the blur timer, not merely past the click: the commit it scheduled
    // is cancelled, so the address that was typed never becomes a second chip.
    await new Promise(resolve => setTimeout(resolve, 400));
    await expect(canvas.getAllByRole("button", {
      name: /^Remove /
    })).toHaveLength(1);
    await expect(canvas.queryByText("a@northwind.example")).not.toBeInTheDocument();
  }
}`,...x.parameters?.docs?.source},description:{story:`The other press the field has to survive, and the reason the blur commit is
still on a timer: a click travelling towards a suggestion must not be answered
by the typed text becoming a chip and the list going with it.`,...x.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness initial={[{
    email: "ada@northwind.example",
    displayName: "Ada Fennimore"
  }, {
    email: "ops@northwind.example"
  }]} />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("To:");
    await userEvent.click(input);
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(canvas.queryByText("ops@northwind.example")).not.toBeInTheDocument());
    await expect(canvas.getByText("Ada Fennimore")).toBeVisible();
  }
}`,...f.parameters?.docs?.source}}};const Re=["SuggestionsOffered","NoMatches","IncompleteAddressIsNotTaken","SendTakesTheAddressStillInTheField","SendRefusesAnEmptyField","SendTakesTheAddressAfterAChip","SendTakesAPastedList","SendRefusesTextThatIsNotAnAddress","SuggestionSurvivesTheBlurItCauses","BackspaceRemovesTheLastChip"];export{f as BackspaceRemovesTheLastChip,h as IncompleteAddressIsNotTaken,u as NoMatches,y as SendRefusesAnEmptyField,v as SendRefusesTextThatIsNotAnAddress,w as SendTakesAPastedList,A as SendTakesTheAddressAfterAChip,S as SendTakesTheAddressStillInTheField,x as SuggestionSurvivesTheBlurItCauses,E as SuggestionsOffered,Re as __namedExportsOrder,ke as default};
