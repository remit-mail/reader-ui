import{r as v,j as p}from"./iframe-DcQUd8TX.js";import{C as u}from"./compose-action-bar-UmhVp-zc.js";import"./preload-helper-PPVm8Dsz.js";import"./loader-circle-D72zYNwN.js";import"./createLucideIcon-cebxmw7o.js";import"./paperclip-BAO4oA0a.js";import"./send-CdgSwpqV.js";import"./trash-zoajb397.js";import"./button-BBLZgXZ0.js";import"./cn-IyxL_b2c.js";const{expect:a,fn:c,userEvent:m,within:l}=__STORYBOOK_MODULE_TEST__,A={title:"Mail/Compose/Parts",component:u,parameters:{layout:"padded",docs:{description:{component:`Send, Discard, and what the draft is doing. Send is never greyed out and
never silent: a state that cannot send carries the sentence that says why,
and the press reports it.`}}},args:{send:{status:"ready"},onSend:c(),onBlocked:c(),onDiscard:c(),save:{status:"idle"}}},o={name:"Unsaved — the draft has no To address yet",args:{send:{status:"blocked",reason:"Add a To address before sending."},save:{status:"unsaved",reason:"Not saved — add a To address to keep this draft."}},play:async({canvasElement:e})=>{const t=l(e);await a(t.getByRole("status")).toHaveTextContent("Not saved — add a To address to keep this draft.")}},r={tags:["!dev"],name:"Blocked — nobody to send to",args:{send:{status:"blocked",reason:"Add a To address before sending."}},render:e=>{const[t,n]=v.useState();return p.jsxs("div",{className:"space-y-2",children:[t&&p.jsx("div",{role:"alert","data-testid":"compose-unavailable",className:"rounded-md bg-danger-soft px-3 py-2 text-sm text-danger",children:t}),p.jsx(u,{...e,onBlocked:s=>{e.onBlocked(s),n(s)}})]})},play:async({args:e,canvasElement:t})=>{const n=l(t);await m.click(n.getByRole("button",{name:"Send"})),await a(n.getByTestId("compose-unavailable")).toHaveTextContent("Add a To address before sending."),await a(e.onSend).not.toHaveBeenCalled()}},d={tags:["!dev"],name:"Attach — pick one or more files",args:{onAttach:c()},play:async({args:e,canvasElement:t})=>{const n=l(t);await a(n.getByRole("button",{name:"Attach files"})).toBeInTheDocument();const s=new File(["%PDF-1.4"],"report.pdf",{type:"application/pdf"}),h=new File(["notes"],"notes.txt",{type:"text/plain"});await m.upload(n.getByTestId("compose-attach-input"),[s,h]),await a(e.onAttach).toHaveBeenCalledWith([s,h])}},i={tags:["!dev"],name:"Blocked — mail is off for this account",args:{send:{status:"blocked",reason:"Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it."}},play:async({args:e,canvasElement:t})=>{const n=l(t);await m.click(n.getByRole("button",{name:"Send"})),await a(e.onBlocked).toHaveBeenCalledWith("Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it."),await a(e.onSend).not.toHaveBeenCalled()}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "Unsaved — the draft has no To address yet",
  args: {
    send: {
      status: "blocked",
      reason: "Add a To address before sending."
    },
    save: {
      status: "unsaved",
      reason: "Not saved — add a To address to keep this draft."
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("Not saved — add a To address to keep this draft.");
  }
}`,...o.parameters?.docs?.source},description:{story:`Nothing has been written to the server yet and nothing will be until the
draft has a To address to be created against. Silence here was the worst of
both: the text was not being kept, and the composer looked exactly like one
that had nothing to keep. The sentence names To rather than "a recipient",
which a message addressed only in Cc already has.`,...o.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Blocked — nobody to send to",
  args: {
    send: {
      status: "blocked",
      reason: "Add a To address before sending."
    }
  },
  render: args => {
    const [reason, setReason] = useState<string>();
    return <div className="space-y-2">
                {reason && <div role="alert" data-testid="compose-unavailable" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
                        {reason}
                    </div>}
                <ComposeActionBar {...args} onBlocked={next => {
        args.onBlocked(next);
        setReason(next);
      }} />
            </div>;
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(canvas.getByTestId("compose-unavailable")).toHaveTextContent("Add a To address before sending.");
    await expect(args.onSend).not.toHaveBeenCalled();
  }
}`,...r.parameters?.docs?.source},description:{story:`Send is never greyed out. Pressing it with nobody to send to reports the
reason where the app would raise its banner — a control that swallowed the
press would be the dead button this bar exists to avoid.`,...r.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Attach — pick one or more files",
  args: {
    onAttach: fn()
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Attach files"
    })).toBeInTheDocument();
    const report = new File(["%PDF-1.4"], "report.pdf", {
      type: "application/pdf"
    });
    const notes = new File(["notes"], "notes.txt", {
      type: "text/plain"
    });
    await userEvent.upload(canvas.getByTestId("compose-attach-input"), [report, notes]);
    await expect(args.onAttach).toHaveBeenCalledWith([report, notes]);
  }
}`,...d.parameters?.docs?.source},description:{story:`The paperclip opens the file picker, and every file picked is handed on in
one call — several files are one gesture, not one each.`,...d.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Blocked — mail is off for this account",
  args: {
    send: {
      status: "blocked",
      reason: "Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it."
    }
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Send"
    }));
    await expect(args.onBlocked).toHaveBeenCalledWith("Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it.");
    await expect(args.onSend).not.toHaveBeenCalled();
  }
}`,...i.parameters?.docs?.source}}};const C=["NotSavedYet","NoRecipient","AttachFiles","MailOff"];export{d as AttachFiles,i as MailOff,r as NoRecipient,o as NotSavedYet,C as __namedExportsOrder,A as default};
