import{A as a}from"./api-vk2Vs72t.js";import{R as n}from"./RootError-C9Y-kYep.js";import"./app-info-OFg2FO6R.js";import"./session-ClJxbk7y.js";import"./request-breadcrumbs-BxaLaPz5.js";import"./pwa-update-D9VZHS8J.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./ErrorState-mGhwBDsX.js";import"./circle-alert-CGF2Gdx6.js";import"./createLucideIcon-cebxmw7o.js";import"./fatal-error-C0PEUacu.js";import"./runtime-config-DBlvo6KV.js";import"./bug-report-C4qup25A.js";import"./FatalErrorOverlay-Cu8CYp4x.js";import"./overlay-scope-CzL74yMH.js";import"./keymap-dispatch-DTaqnLKC.js";import"./octagon-alert-zMGBmHaI.js";const{expect:o,fn:s,within:i}=__STORYBOOK_MODULE_TEST__,O={title:"Playground/Shipped/App/RootError",component:n,parameters:{layout:"fullscreen"},args:{error:new a("Unauthorized",401),reset:s(),info:void 0}},e={play:async({canvasElement:r})=>{const t=i(r);await o(t.getByRole("button",{name:"Retry"})).toBeVisible(),await o(t.queryByRole("alertdialog")).toBeNull()}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "Retry"
    })).toBeVisible();
    await expect(canvas.queryByRole("alertdialog")).toBeNull();
  }
}`,...e.parameters?.docs?.source},description:{story:"A 401 while the session check runs or renews: the retry stays on screen.",...e.parameters?.docs?.description}}};const b=["SessionRefused"];export{e as SessionRefused,b as __namedExportsOrder,O as default};
