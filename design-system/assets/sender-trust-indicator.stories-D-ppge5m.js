import{j as e}from"./iframe-wrmODriB.js";import{c as o}from"./cn-9uPUWyqs.js";import{B as m}from"./badge-BQFo9QPS.js";import{S as u}from"./sparkles-Bj-aTMbM.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BFE4cMjq.js";import"./useRenderElement-j4MJjc1F.js";import"./createLucideIcon-r-G-k1tZ.js";const c=(r,s)=>r==="vip"?"vip":r==="unknown"&&s==="md"?"unknown-pill":"hidden",n=({senderTrust:r,size:s="sm",className:i})=>{const d=c(r,s);return d==="vip"?e.jsx(u,{className:o("text-warning shrink-0",s==="sm"&&"size-3.5",s==="md"&&"size-4",i),"aria-label":"VIP sender","data-testid":"sender-trust-vip"}):d==="unknown-pill"?e.jsx(m,{variant:"outline",className:i,title:"First message from this sender","aria-label":"First message from this sender","data-testid":"sender-trust-unknown",children:"new"}):null};n.__docgenInfo={description:"Inline indicator for the sender's trust gradient.\n\nPer EDD #232: trust is a UI hint, not a security boundary. Keep visuals\nsubtle. The `trusted` flag (image rendering) stays orthogonal — handled\nseparately by `AddressDisplay`.",methods:[],displayName:"SenderTrustIndicator",props:{senderTrust:{required:!0,tsType:{name:"union",raw:'"unknown" | "wellknown" | "vip"',elements:[{name:"literal",value:'"unknown"'},{name:"literal",value:'"wellknown"'},{name:"literal",value:'"vip"'}]},description:""},size:{required:!1,tsType:{name:"union",raw:'"sm" | "md"',elements:[{name:"literal",value:'"sm"'},{name:"literal",value:'"md"'}]},description:"Larger size for the open-message header.",defaultValue:{value:'"sm"',computed:!1}},className:{required:!1,tsType:{name:"string"},description:""}}};const j={title:"Design System/Mail/SenderTrustIndicator",component:n,parameters:{layout:"centered"}},l=({label:r,children:s})=>e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"w-40 text-dense text-muted-foreground",children:r}),s]}),t={name:"Header (md)",render:()=>e.jsxs("div",{className:"space-y-2",children:[e.jsx(l,{label:"vip",children:e.jsx(n,{senderTrust:"vip",size:"md"})}),e.jsx(l,{label:"unknown — new sender",children:e.jsx(n,{senderTrust:"unknown",size:"md"})}),e.jsx(l,{label:"wellknown — silent",children:e.jsx(n,{senderTrust:"wellknown",size:"md"})})]})},a={name:"Inbox row (sm)",render:()=>e.jsxs("div",{className:"space-y-2",children:[e.jsx(l,{label:"vip",children:e.jsx(n,{senderTrust:"vip",size:"sm"})}),e.jsx(l,{label:"unknown — silent on rows",children:e.jsx(n,{senderTrust:"unknown",size:"sm"})}),e.jsx(l,{label:"wellknown — silent",children:e.jsx(n,{senderTrust:"wellknown",size:"sm"})})]})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  name: "Header (md)",
  render: () => <div className="space-y-2">
            <Cell label="vip">
                <SenderTrustIndicator senderTrust="vip" size="md" />
            </Cell>
            <Cell label="unknown — new sender">
                <SenderTrustIndicator senderTrust="unknown" size="md" />
            </Cell>
            <Cell label="wellknown — silent">
                <SenderTrustIndicator senderTrust="wellknown" size="md" />
            </Cell>
        </div>
}`,...t.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  name: "Inbox row (sm)",
  render: () => <div className="space-y-2">
            <Cell label="vip">
                <SenderTrustIndicator senderTrust="vip" size="sm" />
            </Cell>
            <Cell label="unknown — silent on rows">
                <SenderTrustIndicator senderTrust="unknown" size="sm" />
            </Cell>
            <Cell label="wellknown — silent">
                <SenderTrustIndicator senderTrust="wellknown" size="sm" />
            </Cell>
        </div>
}`,...a.parameters?.docs?.source}}};const b=["HeaderSize","RowSize"];export{t as HeaderSize,a as RowSize,b as __namedExportsOrder,j as default};
