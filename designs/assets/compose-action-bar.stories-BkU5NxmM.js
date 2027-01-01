import{r as g,j as m}from"./iframe-AD56Mv96.js";import{C as v}from"./compose-action-bar-BK7lAVEs.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-B59oU-0Y.js";import"./loader-circle-Dq9IqyMI.js";import"./paperclip-CJ1xr7yn.js";import"./send-tixTdqed.js";import"./trash-CRfAZrR2.js";import"./cn-9uPUWyqs.js";import"./button-CQZoAGh1.js";const{expect:a,fn:s,userEvent:u,within:p}=__STORYBOOK_MODULE_TEST__,E={title:"Mail/Compose/Parts",component:v,parameters:{layout:"padded",docs:{description:{component:`Send, Discard, and what the draft is doing. Send is never greyed out and
never silent: a state that cannot send carries the sentence that says why,
and the press reports it.`}}},args:{send:{status:"ready"},onSend:s(),onBlocked:s(),onDiscard:s(),save:{status:"idle"}}},r={name:"Unsaved — the draft was changed somewhere else",args:{send:{status:"blocked",reason:"This draft was changed somewhere else. Look at the other text, then use it or keep yours."},save:{status:"unsaved",reason:"Not saved"}},play:async({canvasElement:e})=>{const t=p(e);await a(t.getByRole("status")).toHaveTextContent("Not saved")}},c={tags:["!dev"],name:"Blocked — nobody to send to",args:{send:{status:"blocked",reason:"Add a To address before sending."}},render:e=>{const[t,n]=g.useState();return m.jsxs("div",{className:"space-y-2",children:[t&&m.jsx("div",{role:"alert","data-testid":"compose-unavailable",className:"rounded-md tint [--c:var(--fabric-bad)] px-3 py-2 text-dense",children:t}),m.jsx(v,{...e,onBlocked:o=>{e.onBlocked(o),n(o)}})]})},play:async({args:e,canvasElement:t})=>{const n=p(t);await u.click(n.getByRole("button",{name:"Send"})),await a(n.getByTestId("compose-unavailable")).toHaveTextContent("Add a To address before sending."),await a(e.onSend).not.toHaveBeenCalled()}},i={tags:["!dev"],name:"Attach — pick one or more files",args:{onAttach:s()},play:async({args:e,canvasElement:t})=>{const n=p(t);await a(n.getByRole("button",{name:"Attach files"})).toBeInTheDocument();const o=new File(["%PDF-1.4"],"report.pdf",{type:"application/pdf"}),h=new File(["notes"],"notes.txt",{type:"text/plain"});await u.upload(n.getByTestId("compose-attach-input"),[o,h]),await a(e.onAttach).toHaveBeenCalledWith([o,h])}},d={args:{onAttach:s(),formatting:{isOpen:!0,onToggle:s()}}},l={tags:["!dev"],name:"Blocked — mail is off for this account",args:{send:{status:"blocked",reason:"Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it."}},play:async({args:e,canvasElement:t})=>{const n=p(t);await u.click(n.getByRole("button",{name:"Send"})),await a(e.onBlocked).toHaveBeenCalledWith("Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it."),await a(e.onSend).not.toHaveBeenCalled()}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Unsaved — the draft was changed somewhere else",
  args: {
    send: {
      status: "blocked",
      reason: "This draft was changed somewhere else. Look at the other text, then use it or keep yours."
    },
    save: {
      status: "unsaved",
      reason: "Not saved"
    }
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("Not saved");
  }
}`,...r.parameters?.docs?.source},description:{story:`The draft was changed somewhere else, so nothing typed here is saved over it
until the person picks a text. An alert above the bar shows the other one.`,...r.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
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
                {reason && <div role="alert" data-testid="compose-unavailable" className="rounded-md tint [--c:var(--fabric-bad)] px-3 py-2 text-dense">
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
}`,...c.parameters?.docs?.source},description:{story:`Send is never greyed out. Pressing it with nobody to send to reports the
reason where the app would raise its banner — a control that swallowed the
press would be the dead button this bar exists to avoid.`,...c.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source},description:{story:`The paperclip opens the file picker, and every file picked is handed on in
one call — several files are one gesture, not one each.`,...i.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    onAttach: fn(),
    formatting: {
      isOpen: true,
      onToggle: fn()
    }
  }
}`,...d.parameters?.docs?.source},description:{story:"A phone keeps the formatting row behind this button.",...d.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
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
}`,...l.parameters?.docs?.source}}};const C=["NotSaved","NoRecipient","AttachFiles","Formatting","MailOff"];export{i as AttachFiles,d as Formatting,l as MailOff,c as NoRecipient,r as NotSaved,C as __namedExportsOrder,E as default};
