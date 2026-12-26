import{r as w,j as B}from"./iframe-CupnK-LR.js";import{C as u}from"./compose-attachments-DSt06Zth.js";import"./preload-helper-PPVm8Dsz.js";import"./circle-alert-CZCU8PJ6.js";import"./createLucideIcon-DFQQEYhr.js";import"./loader-circle-CY2Txv76.js";import"./paperclip-DBKEoxQ8.js";import"./x-B7EjNfBT.js";import"./attachment-file-lxgUGUUR.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const{expect:a,fn:p,userEvent:g,within:d}=__STORYBOOK_MODULE_TEST__,F={title:"Mail/Compose/Parts",component:u,parameters:{layout:"padded",docs:{description:{component:`The files on a draft while it is being written (#679). The app owns the
upload and hands back per-file state; a refusal carries the server's own
sentence, which names the file, its size and the cap.`}}},args:{onRemove:p(),onRetry:p()}},m={key:"att-1",filename:"Q3 board pack.pdf",sizeBytes:2411724,state:{status:"attached"}},v={key:"att-2",filename:"site-plan.png",sizeBytes:486120,state:{status:"attached"}},y='"site-survey.mov" is 31.4 MB, over the 25.0 MB a message can carry.',r={name:"Attached — two files ready to send",args:{items:[m,v]},play:async({canvasElement:t})=>{const e=d(t).getAllByTestId("compose-attachment");await a(e).toHaveLength(2),await a(e[0]).toHaveTextContent("Q3 board pack.pdf"),await a(e[0]).toHaveTextContent("2.3 MB")}},i={name:"Uploading — one file still on its way",args:{items:[m,{key:"att-3",filename:"minutes.docx",sizeBytes:88064,state:{status:"uploading"}}]}},s={name:"Forwarded — the files of the original go along",args:{items:[m,{...v,state:{status:"adding"}},{key:"att-3",filename:"minutes.docx",sizeBytes:88064,state:{status:"waiting"}}]}},o={tags:["!dev"],name:"Refused — the file is over the message limit",args:{items:[m,{key:"refused-1",filename:"site-survey.mov",sizeBytes:32925696,state:{status:"failed",reason:y,retryable:!1}}]},render:t=>{const[n,e]=w.useState(t.items);return B.jsx(u,{...t,items:n,onRemove:l=>{t.onRemove(l),e(h=>h.filter(f=>f.key!==l))}})},play:async({args:t,canvasElement:n})=>{const e=d(n);await a(e.getByRole("alert")).toHaveTextContent(y),await a(e.queryByRole("button",{name:"Try again"})).not.toBeInTheDocument(),await g.click(e.getByRole("button",{name:"Remove site-survey.mov"})),await a(t.onRemove).toHaveBeenCalledWith("refused-1"),await a(e.queryByRole("alert")).not.toBeInTheDocument(),await a(e.getAllByTestId("compose-attachment")).toHaveLength(1)}},c={tags:["!dev"],name:"Failed — the upload dropped, and can be tried again",args:{items:[{key:"att-4",filename:"contract.pdf",sizeBytes:1204224,state:{status:"failed",reason:'"contract.pdf" did not finish uploading: the connection dropped. Try again.',retryable:!0}}]},play:async({args:t,canvasElement:n})=>{const e=d(n);await g.click(e.getByRole("button",{name:"Try again"})),await a(t.onRetry).toHaveBeenCalledWith("att-4")}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  name: "Attached — two files ready to send",
  args: {
    items: [boardPack, sitePlan]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByTestId("compose-attachment");
    await expect(rows).toHaveLength(2);
    await expect(rows[0]).toHaveTextContent("Q3 board pack.pdf");
    await expect(rows[0]).toHaveTextContent("2.3 MB");
  }
}`,...r.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "Uploading — one file still on its way",
  args: {
    items: [boardPack, {
      key: "att-3",
      filename: "minutes.docx",
      sizeBytes: 88_064,
      state: {
        status: "uploading"
      }
    }]
  }
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "Forwarded — the files of the original go along",
  args: {
    items: [boardPack, {
      ...sitePlan,
      state: {
        status: "adding"
      }
    }, {
      key: "att-3",
      filename: "minutes.docx",
      sizeBytes: 88_064,
      state: {
        status: "waiting"
      }
    }]
  }
}`,...s.parameters?.docs?.source},description:{story:"The files of the original, from Forward until each one is on the draft.",...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Refused — the file is over the message limit",
  args: {
    items: [boardPack, {
      key: "refused-1",
      filename: "site-survey.mov",
      sizeBytes: 32_925_696,
      state: {
        status: "failed",
        reason: OVER_LIMIT_REASON,
        retryable: false
      }
    }]
  },
  render: args => {
    const [items, setItems] = useState(args.items);
    return <ComposeAttachments {...args} items={items} onRemove={key => {
      args.onRemove(key);
      setItems(current => current.filter(item => item.key !== key));
    }} />;
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent(OVER_LIMIT_REASON);
    await expect(canvas.queryByRole("button", {
      name: "Try again"
    })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", {
      name: "Remove site-survey.mov"
    }));
    await expect(args.onRemove).toHaveBeenCalledWith("refused-1");
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
    await expect(canvas.getAllByTestId("compose-attachment")).toHaveLength(1);
  }
}`,...o.parameters?.docs?.source},description:{story:`A file over the cap is refused by the server before a byte moves, and the
row stays until it is removed, carrying the refusal. There is no retry: the
same file would be refused the same way.`,...o.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  name: "Failed — the upload dropped, and can be tried again",
  args: {
    items: [{
      key: "att-4",
      filename: "contract.pdf",
      sizeBytes: 1_204_224,
      state: {
        status: "failed",
        reason: '"contract.pdf" did not finish uploading: the connection dropped. Try again.',
        retryable: true
      }
    }]
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Try again"
    }));
    await expect(args.onRetry).toHaveBeenCalledWith("att-4");
  }
}`,...c.parameters?.docs?.source}}};const M=["Attached","Uploading","Forwarded","OverLimit","UploadFailed"];export{r as Attached,s as Forwarded,o as OverLimit,c as UploadFailed,i as Uploading,M as __namedExportsOrder,F as default};
