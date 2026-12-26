import{j as s,r as i}from"./iframe-CupnK-LR.js";import{C as r}from"./compose-mode-toggle-PSEtHuH_.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";const{expect:o,userEvent:c,within:p}=__STORYBOOK_MODULE_TEST__,f={title:"Mail/Compose/Parts",component:r,parameters:{layout:"centered",docs:{description:{component:'The control that swaps the writing surface. It reads "Plain text" in both\nstates — the label names the mode it offers, and `aria-pressed` carries\nwhich one is up, so the control never changes under the finger.'}}}},l=({start:a})=>{const[e,n]=i.useState(a);return s.jsx(r,{mode:e,onToggle:()=>n(e==="plain"?"rich":"plain")})},t={tags:["!dev"],render:()=>s.jsx(l,{start:"rich"}),play:async({canvasElement:a})=>{const e=p(a).getByTestId("compose-mode-toggle");await o(e).toHaveAttribute("aria-pressed","false"),await c.click(e),await o(e).toHaveAttribute("aria-pressed","true"),await o(e).toHaveTextContent("Plain text")}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  render: () => <Harness start="rich" />,
  play: async ({
    canvasElement
  }) => {
    const toggle = within(canvasElement).getByTestId("compose-mode-toggle");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveTextContent("Plain text");
  }
}`,...t.parameters?.docs?.source}}};const E=["PressedStateFollowsTheMode"];export{t as PressedStateFollowsTheMode,E as __namedExportsOrder,f as default};
