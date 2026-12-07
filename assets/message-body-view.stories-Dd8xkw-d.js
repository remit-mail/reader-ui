import{j as t}from"./iframe-DcQUd8TX.js";import{a as o}from"./message-body-view-BblouLL7.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-IyxL_b2c.js";import"./purify.es-BGCr_sdL.js";import"./isolated-email-frame-CohSLweF.js";import"./use-gesture-react.esm-BXznrTfL.js";const a=`
<div style="font-family: Helvetica, Arial, sans-serif; background:#ffffff; color:#1a1a1a; padding:20px;">
    <img src="https://tracker.example/hero.png" alt="Hero" width="560" />
    <h1 style="font-size:22px;">Summer sale</h1>
    <p>Up to 40% off everything this weekend.</p>
    <img src="https://tracker.example/footer.png" alt="Footer" width="560" />
</div>
`,s=r=>t.jsx("div",{style:{width:720},children:t.jsx(r,{})}),g={title:"Mail/Reading",component:o,parameters:{layout:"padded"},argTypes:{isDark:{control:"boolean"},allowImages:{control:"boolean"}}},e={args:{html:a,category:"marketing",allowImages:!1,renderBlockedNotice:r=>t.jsxs("div",{className:"mb-3 rounded-md bg-surface-sunken/50 px-3 py-2 text-sm text-fg-muted",children:[r," image",r>1?"s":""," blocked for privacy"]})},decorators:[s]};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    html: WITH_REMOTE_IMAGES,
    category: "marketing",
    allowImages: false,
    renderBlockedNotice: count => <div className="mb-3 rounded-md bg-surface-sunken/50 px-3 py-2 text-sm text-fg-muted">
                {count} image{count > 1 ? "s" : ""} blocked for privacy
            </div>
  },
  decorators: [COLUMN]
}`,...e.parameters?.docs?.source},description:{story:"Images blocked: the sanitizer swaps remote images for placeholders and the\n privacy notice reports the count via `renderBlockedNotice`.",...e.parameters?.docs?.description}}};const f=["ImagesBlocked"];export{e as ImagesBlocked,f as __namedExportsOrder,g as default};
