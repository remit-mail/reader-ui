import{j as e,r as C}from"./iframe-CupnK-LR.js";import{C as v,a as x,b as h,c as O,d as S,e as b}from"./compose-alerts-xRN0Agk-.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-DFQQEYhr.js";import"./triangle-alert-DZtnsUo5.js";import"./alert-CUDljE4a.js";import"./index-BFE4cMjq.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const{expect:y,fn:o,userEvent:w,within:F}=__STORYBOOK_MODULE_TEST__,H={title:"Mail/Compose/Alerts",component:v,parameters:{layout:"padded",docs:{description:{component:`The selected account has no SMTP host. Send stays pressable and explains
itself; this says the same thing before the user reaches for it, and carries
the way out rather than leaving them to find Settings.`}}},args:{onConfigure:o().mockName("onConfigure")}},t={},a={render:()=>e.jsx(h,{mode:"forward",reason:"attachments-only",leftBehind:["pictures from the web"]})},n={render:()=>e.jsx(S,{pictures:["pictures from the web"]})},i={render:()=>e.jsx(O,{})},f=({reason:r})=>{const[g,T]=C.useState(!1);return e.jsx(b,{reason:r,fields:[["Subject","Lunch on Thursday"]],text:`Could we start at ten?

The room is free until noon.`,onUse:o(),onKeepMine:r==="not-saved"?o():void 0,onDelete:r==="not-saved"?void 0:o(),isOpen:g,onOpenChange:T})},s={render:()=>e.jsxs("div",{className:"grid gap-2",children:[e.jsx(f,{reason:"not-in-draft"}),e.jsx(f,{reason:"not-saved"}),e.jsx(f,{reason:"replaced"})]}),play:async({canvas:r})=>{await w.click(r.getAllByRole("button",{name:"Show other text"})[0]),await y(r.getByRole("region",{name:"Other text"})).toHaveFocus()}},c={render:()=>e.jsx(x,{filenames:["minutes-of-the-meeting-about-the-boathouse-and-the-old-mill-final-2.docx"],onLeaveOut:o()})},d={render:()=>e.jsx(x,{filenames:["plan.pdf","budget.xlsx"],onLeaveOut:o()})},m={render:()=>e.jsx(h,{mode:"reply",reason:"attachments-only"})},p={render:()=>e.jsx(h,{mode:"forward",reason:"too-large"})},l={render:()=>e.jsx(h,{mode:"reply",reason:"too-large"})},u={tags:["!dev"],args:{onConfigure:o()},play:async({args:r,canvasElement:g})=>{await w.click(F(g).getByRole("button",{name:/Configure SMTP/})),await y(r.onConfigure).toHaveBeenCalled()}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeQuoteMissingAlert mode="forward" reason="attachments-only" leftBehind={["pictures from the web"]} />
}`,...a.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeLeftBehindAlert pictures={["pictures from the web"]} />
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeMayMissFilesAlert />
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <div className="grid gap-2">
            <OtherText reason="not-in-draft" />
            <OtherText reason="not-saved" />
            <OtherText reason="replaced" />
        </div>,
  play: async ({
    canvas
  }) => {
    await userEvent.click(canvas.getAllByRole("button", {
      name: "Show other text"
    })[0]);
    await expect(canvas.getByRole("region", {
      name: "Other text"
    })).toHaveFocus();
  }
}`,...s.parameters?.docs?.source},description:{story:"A draft with two texts, in the three ways it can be left with them.",...s.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeRefusedFiles filenames={["minutes-of-the-meeting-about-the-boathouse-and-the-old-mill-final-2.docx"]} onLeaveOut={fn()} />
}`,...c.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeRefusedFiles filenames={["plan.pdf", "budget.xlsx"]} onLeaveOut={fn()} />
}`,...d.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeQuoteMissingAlert mode="reply" reason="attachments-only" />
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeQuoteMissingAlert mode="forward" reason="too-large" />
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <ComposeQuoteMissingAlert mode="reply" reason="too-large" />
}`,...l.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  args: {
    onConfigure: fn()
  },
  play: async ({
    args,
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /Configure SMTP/
    }));
    await expect(args.onConfigure).toHaveBeenCalled();
  }
}`,...u.parameters?.docs?.source}}};const I=["NoSmtp","NothingToForward","PicturesLeftBehind","OlderForward","OtherTexts","FileRefused","FilesRefused","NothingToQuote","TooLargeToForward","TooLargeToQuote","TheWayOutIsReachable"];export{c as FileRefused,d as FilesRefused,t as NoSmtp,a as NothingToForward,m as NothingToQuote,i as OlderForward,s as OtherTexts,n as PicturesLeftBehind,u as TheWayOutIsReachable,p as TooLargeToForward,l as TooLargeToQuote,I as __namedExportsOrder,H as default};
