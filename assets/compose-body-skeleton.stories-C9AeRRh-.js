import{j as s}from"./iframe-DcQUd8TX.js";import{C as t}from"./compose-body-skeleton-HV1nA1vy.js";import"./preload-helper-PPVm8Dsz.js";const{expect:a,within:n}=__STORYBOOK_MODULE_TEST__,d={title:"Mail/Compose/Parts",component:t,decorators:[o=>s.jsx("div",{className:"h-80 w-[560px] border border-line bg-canvas",children:s.jsx(o,{})})]},e={tags:["!dev"],play:async({canvasElement:o})=>{await a(n(o).getByTestId("compose-body-skeleton")).toBeVisible()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  tags: ["!dev"],
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByTestId("compose-body-skeleton")).toBeVisible();
  }
}`,...e.parameters?.docs?.source}}};const m=["Loading"];export{e as Loading,m as __namedExportsOrder,d as default};
