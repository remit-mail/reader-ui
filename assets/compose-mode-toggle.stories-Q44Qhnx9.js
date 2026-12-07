import{j as o,r as i}from"./iframe-DcQUd8TX.js";import{C as r}from"./compose-mode-toggle-B1Use-fg.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-IyxL_b2c.js";import"./button-BBLZgXZ0.js";const{expect:s,userEvent:c,within:l}=__STORYBOOK_MODULE_TEST__,x={title:"Mail/Compose/Parts",component:r,parameters:{layout:"centered",docs:{description:{component:'The control that swaps the writing surface. It reads "Plain text" in both\nstates — the label names the mode it offers, and `aria-pressed` carries\nwhich one is up, so the control never changes under the finger.'}}}},p=({start:a})=>{const[e,n]=i.useState(a);return o.jsx(r,{mode:e,onToggle:()=>n(e==="plain"?"rich":"plain")})},t={tags:["!dev"],render:()=>o.jsx(p,{start:"rich"}),play:async({canvasElement:a})=>{const e=l(a).getByTestId("compose-mode-toggle");await s(e).toHaveAttribute("aria-pressed","false"),await c.click(e),await s(e).toHaveAttribute("aria-pressed","true"),await s(e).toHaveTextContent("Plain text")}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...t.parameters?.docs?.source}}};const w=["PressedStateFollowsTheMode"];export{t as PressedStateFollowsTheMode,w as __namedExportsOrder,x as default};
