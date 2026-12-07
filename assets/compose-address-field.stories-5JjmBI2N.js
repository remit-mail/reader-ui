import{j as s,r}from"./iframe-DcQUd8TX.js";import{C as L}from"./compose-address-field-BSxr7uUx.js";import"./preload-helper-PPVm8Dsz.js";import"./suggest-list-C4WjqWbQ.js";import"./cn-IyxL_b2c.js";import"./x-BQ0EIaQU.js";import"./createLucideIcon-cebxmw7o.js";const{expect:a,userEvent:n,waitFor:D,within:i}=__STORYBOOK_MODULE_TEST__,P=[{email:"ada@northwind.example",displayName:"Ada Lovelace"},{email:"grace@northwind.example",displayName:"Grace Hopper"},{email:"ops@northwind.example"}],$={title:"Mail/Compose/Parts",component:L,parameters:{layout:"padded",docs:{description:{component:`Recipients as chips, with a typeahead over the addresses the account already
knows. Nothing here fetches: the app hands the candidates in and is told what
has been typed, which is what makes the empty-result story below the same
component the app renders.`}}}},T=({initial:t=[],candidates:e=P,label:o="To"})=>{const[c,d]=r.useState(t),[l,I]=r.useState(""),B=e.filter(p=>`${p.displayName??""} ${p.email}`.toLowerCase().includes(l.toLowerCase()));return s.jsx("div",{className:"w-[520px]",children:s.jsx(L,{label:o,addresses:c,onChange:d,placeholder:"Recipients",suggestions:l.length>=2?B:[],onQueryChange:I})})},E={tags:["!dev"],render:()=>s.jsx(T,{}),play:async({canvasElement:t})=>{const e=i(t).getByLabelText("To:");await n.type(e,"ada");const o=await i(t).findByRole("listbox");await a(i(o).getByText("Ada Lovelace")).toBeVisible(),await n.click(i(o).getByText("Ada Lovelace")),await a(i(t).getByText("Ada Lovelace")).toBeInTheDocument()}},u={tags:["!dev"],render:()=>s.jsx(T,{candidates:[]}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await n.type(o,"someone@elsewhere.example{enter}"),await a(e.queryByRole("listbox")).not.toBeInTheDocument(),await a(e.getByText("someone@elsewhere.example")).toBeVisible()}},h={tags:["!dev"],render:()=>s.jsx(T,{candidates:[]}),play:async({canvasElement:t})=>{const e=i(t).getByLabelText("To:");await n.type(e,"not-an-address{enter}"),await a(e).toHaveValue("not-an-address")}},N="Add a To address before sending.",j=t=>`To holds "${t}", which is not an address.`,g=({initial:t=[]})=>{const[e,o]=r.useState(t),[c,d]=r.useState({entries:[],unparsed:""}),[l,I]=r.useState(void 0),[B,p]=r.useState(void 0),k=r.useRef(null),R=(m,b)=>{if(m.trim())return j(m.trim());if(b===0)return N};return s.jsxs("div",{className:"w-[520px]",children:[s.jsx(L,{label:"To",addresses:e,onChange:o,placeholder:"Recipients",onPendingChange:d,ref:k}),s.jsx("button",{type:"button",onClick:()=>{const m=R(c.unparsed,e.length+c.entries.length);if(m!==void 0){p(m);return}const b=k.current?.commitPending(),H=b?.addresses??e,C=R(b?.unparsed??"",H.length);if(C!==void 0){p(C);return}I(H.map(V=>V.email))},children:"Send"}),l!==void 0&&s.jsx("p",{"data-testid":"sent-to",children:l.join(", ")}),B!==void 0&&s.jsx("p",{"data-testid":"refusal",children:B})]})},S={tags:["!dev"],render:()=>s.jsx(g,{}),play:async({canvasElement:t})=>{const e=i(t);await n.type(e.getByLabelText("To:"),"typed@northwind.example"),await n.click(e.getByRole("button",{name:"Send"})),await a(e.getByTestId("sent-to")).toHaveTextContent("typed@northwind.example"),await a(e.queryByTestId("refusal")).not.toBeInTheDocument()}},y={tags:["!dev"],render:()=>s.jsx(g,{}),play:async({canvasElement:t})=>{const e=i(t);await n.click(e.getByRole("button",{name:"Send"})),await a(e.getByTestId("refusal")).toHaveTextContent(N)}},A={tags:["!dev"],render:()=>s.jsx(g,{initial:[{email:"chipped@northwind.example"}]}),play:async({canvasElement:t})=>{const e=i(t);await n.type(e.getByLabelText("To:"),"typed@northwind.example"),await n.click(e.getByRole("button",{name:"Send"})),await a(e.getByTestId("sent-to")).toHaveTextContent("chipped@northwind.example, typed@northwind.example")}},w={tags:["!dev"],render:()=>s.jsx(g,{}),play:async({canvasElement:t})=>{const e=i(t);await n.click(e.getByLabelText("To:")),await n.paste("alice@northwind.example, bob@northwind.example"),await n.click(e.getByRole("button",{name:"Send"})),await a(e.getByTestId("sent-to")).toHaveTextContent("alice@northwind.example, bob@northwind.example")}},v={tags:["!dev"],render:()=>s.jsx(g,{initial:[{email:"chipped@northwind.example"}]}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await n.type(o,"alice@northwind"),await n.click(e.getByRole("button",{name:"Send"})),await a(e.getByTestId("refusal")).toHaveTextContent(j("alice@northwind")),await a(e.queryByTestId("sent-to")).not.toBeInTheDocument(),await a(o).toHaveValue("alice@northwind")}},q=[{email:"beta@northwind.example",displayName:"Beta Team"},{email:"a@northwind.example.org",displayName:"Alpha Team"}],x={tags:["!dev"],render:()=>s.jsx(T,{candidates:q}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await n.type(o,"a@northwind.example");const c=await e.findByRole("listbox");await n.click(i(c).getByText("Beta Team")),await a(e.getByText("Beta Team")).toBeVisible(),await a(o).toHaveValue(""),await new Promise(d=>setTimeout(d,400)),await a(e.getAllByRole("button",{name:/^Remove /})).toHaveLength(1),await a(e.queryByText("a@northwind.example")).not.toBeInTheDocument()}},f={tags:["!dev"],render:()=>s.jsx(T,{initial:[{email:"ada@northwind.example",displayName:"Ada Lovelace"},{email:"ops@northwind.example"}]}),play:async({canvasElement:t})=>{const e=i(t),o=e.getByLabelText("To:");await n.click(o),await n.keyboard("{Backspace}"),await D(()=>a(e.queryByText("ops@northwind.example")).not.toBeInTheDocument()),await a(e.getByText("Ada Lovelace")).toBeVisible()}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness />,
  play: async ({
    canvasElement
  }) => {
    const input = within(canvasElement).getByLabelText("To:");
    await userEvent.type(input, "ada");
    const list = await within(canvasElement).findByRole("listbox");
    await expect(within(list).getByText("Ada Lovelace")).toBeVisible();
    await userEvent.click(within(list).getByText("Ada Lovelace"));
    await expect(within(canvasElement).getByText("Ada Lovelace")).toBeInTheDocument();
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
    await expect(canvas.queryByRole("listbox")).not.toBeInTheDocument();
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
    const list = await canvas.findByRole("listbox");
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
    displayName: "Ada Lovelace"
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
    await expect(canvas.getByText("Ada Lovelace")).toBeVisible();
  }
}`,...f.parameters?.docs?.source}}};const G=["SuggestionsOffered","NoMatches","IncompleteAddressIsNotTaken","SendTakesTheAddressStillInTheField","SendRefusesAnEmptyField","SendTakesTheAddressAfterAChip","SendTakesAPastedList","SendRefusesTextThatIsNotAnAddress","SuggestionSurvivesTheBlurItCauses","BackspaceRemovesTheLastChip"];export{f as BackspaceRemovesTheLastChip,h as IncompleteAddressIsNotTaken,u as NoMatches,y as SendRefusesAnEmptyField,v as SendRefusesTextThatIsNotAnAddress,w as SendTakesAPastedList,A as SendTakesTheAddressAfterAChip,S as SendTakesTheAddressStillInTheField,x as SuggestionSurvivesTheBlurItCauses,E as SuggestionsOffered,G as __namedExportsOrder,$ as default};
