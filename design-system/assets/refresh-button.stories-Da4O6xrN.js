import{j as e}from"./iframe-wrmODriB.js";import{c as b}from"./cn-9uPUWyqs.js";import{B as w}from"./button-C3pL_-zL.js";import{C as N}from"./circle-alert-BJYr61ie.js";import{C as k}from"./circle-check-big-DxlieWvY.js";import{c as j}from"./createLucideIcon-r-G-k1tZ.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";const f={name:"refresh-cw",size:24,node:[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]};f.node;const R=j(f);function t({state:s,onRefresh:g,label:r,errorMessage:m,hasUpdate:u,className:x}){const l=s==="refreshing",h=s==="error",p=s==="success",v=h?e.jsx(N,{className:"size-4 text-destructive"}):p?e.jsx(k,{className:"size-4 text-success"}):e.jsx(R,{className:b("size-4",l&&"animate-spin")}),y=h?`${r} — failed: ${m??"try again"}`:l?`${r} — refreshing`:p?`${r} — up to date`:u?`${r} — new mail`:r;return e.jsxs("div",{className:"relative inline-flex",children:[e.jsx(w,{variant:"ghost",size:"icon-sm",onClick:g,disabled:l,"aria-label":y,"aria-busy":l||void 0,title:h?m:r,className:x,children:v}),s==="idle"&&u&&e.jsx("span",{"aria-hidden":"true",className:"absolute right-1 top-1 size-1.5 rounded-full bg-link"})]})}t.__docgenInfo={description:`The one refresh control, shared by the inbox header, the unified inbox header
and the shell's global refresh — three call sites, one affordance. States:

- idle: a plain refresh glyph, optionally carrying the "new mail" dot.
- refreshing: the same glyph spinning, disabled — never a second click
  stacked on the one in flight.
- success: a brief checkmark, the caller's cue that nothing was left
  unresolved (reverts to idle on its own after a beat).
- error: an alert glyph naming what failed, in the tooltip and the
  accessible name; clicking it retries the same action. A refresh that
  never answers must land here, not spin forever.`,methods:[],displayName:"RefreshButton",props:{state:{required:!0,tsType:{name:"union",raw:'"idle" | "refreshing" | "success" | "error"',elements:[{name:"literal",value:'"idle"'},{name:"literal",value:'"refreshing"'},{name:"literal",value:'"success"'},{name:"literal",value:'"error"'}]},description:""},onRefresh:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},label:{required:!0,tsType:{name:"string"},description:'What this refreshes, e.g. "Refresh inbox", "Refresh unified inbox". Also the\nretry action\'s name while `state` is "error".'},errorMessage:{required:!1,tsType:{name:"string"},description:'What failed and the likely fix, shown as the tooltip and appended to the\naccessible name. Required once `state` is "error" — a failure with\nnothing said is a dead button.'},hasUpdate:{required:!1,tsType:{name:"boolean"},description:`Mail arrived since this was last acted on — the once-a-minute background
poll's own signal, surfaced as a quiet dot rather than reloading anything.
Only shown at rest; a refresh already in flight or just finished has
nothing left to point at.`},className:{required:!1,tsType:{name:"string"},description:""}}};const F={title:"Design System/Mail/RefreshButton",component:t,args:{label:"Refresh inbox",onRefresh:()=>{}}},a={args:{state:"idle"}},i={args:{state:"idle",hasUpdate:!0}},n={args:{state:"refreshing"}},o={args:{state:"success"}},c={args:{state:"error",errorMessage:"Couldn't reach the server — check your connection"}},d={render:s=>e.jsxs("div",{className:"flex items-center gap-4 p-4",children:[e.jsxs("div",{className:"flex flex-col items-center gap-1 text-xs text-muted-foreground",children:[e.jsx(t,{...s,state:"idle"}),"Idle"]}),e.jsxs("div",{className:"flex flex-col items-center gap-1 text-xs text-muted-foreground",children:[e.jsx(t,{...s,state:"idle",hasUpdate:!0}),"New mail"]}),e.jsxs("div",{className:"flex flex-col items-center gap-1 text-xs text-muted-foreground",children:[e.jsx(t,{...s,state:"refreshing"}),"Refreshing"]}),e.jsxs("div",{className:"flex flex-col items-center gap-1 text-xs text-muted-foreground",children:[e.jsx(t,{...s,state:"success"}),"Success"]}),e.jsxs("div",{className:"flex flex-col items-center gap-1 text-xs text-muted-foreground",children:[e.jsx(t,{...s,state:"error",errorMessage:"Couldn't reach the server"}),"Failed"]})]})};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    state: "idle"
  }
}`,...a.parameters?.docs?.source},description:{story:"At rest, nothing to report.",...a.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    state: "idle",
    hasUpdate: true
  }
}`,...i.parameters?.docs?.source},description:{story:`The background poll found new mail; the dot is the whole message — nothing
reloads until this is clicked.`,...i.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    state: "refreshing"
  }
}`,...n.parameters?.docs?.source},description:{story:`A sync round is in flight — the glyph spins and the button won't stack a
second click on top of it.`,...n.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    state: "success"
  }
}`,...o.parameters?.docs?.source},description:{story:"Confirms the refresh landed with nothing left unresolved.",...o.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    state: "error",
    errorMessage: "Couldn't reach the server — check your connection"
  }
}`,...c.parameters?.docs?.source},description:{story:`The refresh could not be confirmed — a real reason in the tooltip and the
accessible name, and clicking retries the same action.`,...c.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: args => <div className="flex items-center gap-4 p-4">
            <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                <RefreshButton {...args} state="idle" />
                Idle
            </div>
            <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                <RefreshButton {...args} state="idle" hasUpdate />
                New mail
            </div>
            <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                <RefreshButton {...args} state="refreshing" />
                Refreshing
            </div>
            <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                <RefreshButton {...args} state="success" />
                Success
            </div>
            <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                <RefreshButton {...args} state="error" errorMessage="Couldn't reach the server" />
                Failed
            </div>
        </div>
}`,...d.parameters?.docs?.source},description:{story:"All four states side by side.",...d.parameters?.docs?.description}}};const L=["Idle","NewMailAvailable","Refreshing","Success","Failed","AllStates"];export{d as AllStates,c as Failed,a as Idle,i as NewMailAvailable,n as Refreshing,o as Success,L as __namedExportsOrder,F as default};
