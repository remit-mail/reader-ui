import{j as r}from"./iframe-AD56Mv96.js";import{M as t}from"./message-body-view-CS0j0hz2.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./picture-url-B45LwYtc.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-DdOTyQdv.js";import"./button-CQZoAGh1.js";const a=`
<div style="font-family: Helvetica, Arial, sans-serif; background:#ffffff; color:#1a1a1a; padding:20px;">
    <img src="https://tracker.example/hero.png" alt="Hero" width="560" />
    <h1 style="font-size:22px;">Summer sale</h1>
    <p>Up to 40% off everything this weekend.</p>
    <img src="https://tracker.example/footer.png" alt="Footer" width="560" />
</div>
`,s=o=>r.jsx("div",{style:{width:720},children:r.jsx(o,{})}),f={title:"Mail/Reading",component:t,parameters:{layout:"padded"},argTypes:{isDark:{control:"boolean"},allowImages:{control:"boolean"}}},e={args:{html:a,category:"marketing",allowImages:!1,renderBlockedNotice:o=>r.jsxs("div",{className:"mb-3 rounded-md bg-muted/50 px-3 py-2 text-dense text-muted-foreground",children:[o," image",o>1?"s":""," blocked for privacy"]})},decorators:[s]};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    html: WITH_REMOTE_IMAGES,
    category: "marketing",
    allowImages: false,
    renderBlockedNotice: count => <div className="mb-3 rounded-md bg-muted/50 px-3 py-2 text-dense text-muted-foreground">
                {count} image{count > 1 ? "s" : ""} blocked for privacy
            </div>
  },
  decorators: [COLUMN]
}`,...e.parameters?.docs?.source},description:{story:"Images blocked: the sanitizer swaps remote images for placeholders and the\n privacy notice reports the count via `renderBlockedNotice`.",...e.parameters?.docs?.description}}};const u=["ImagesBlocked"];export{e as ImagesBlocked,u as __namedExportsOrder,f as default};
