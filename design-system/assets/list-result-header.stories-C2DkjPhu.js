import{j as o}from"./iframe-wrmODriB.js";import{S as d}from"./search-OmYpbYrp.js";import"./preload-helper-PPVm8Dsz.js";import"./createLucideIcon-r-G-k1tZ.js";const l=e=>e.toLocaleString(),m=(e,i)=>{if(e.kind==="unknown")return`Results for “${i}”`;const u=e.value===1?"result":"results";return`${l(e.value)} ${u} for “${i}”`};function c({query:e,count:i}){return o.jsxs("div",{className:"flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-2",children:[o.jsx(d,{className:"size-4 text-muted-foreground","aria-hidden":"true"}),o.jsx("span",{className:"text-dense text-muted-foreground",children:m(i,e)})]})}c.__docgenInfo={description:`Names what the list is showing, and how much of it there is.

The number is the server's count of the whole match set, never the length of
the pages fetched so far: a page length presented as a total contradicts the
completeness the filtered empty state states in the same view (#307).`,methods:[],displayName:"ListResultHeader",props:{query:{required:!0,tsType:{name:"string"},description:"The query as the reader typed it, quoted back to them."},count:{required:!0,tsType:{name:"union",raw:`| { kind: "exact"; value: number }
| { kind: "unknown" }`,elements:[{name:"signature",type:"object",raw:'{ kind: "exact"; value: number }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"exact"',required:!0}},{key:"value",value:{name:"number",required:!0}}]}},{name:"signature",type:"object",raw:'{ kind: "unknown" }',signature:{properties:[{key:"kind",value:{name:"literal",value:'"unknown"',required:!0}}]}}]},description:""}}};const p=e=>o.jsx("div",{className:"overflow-hidden rounded-lg border border-border bg-background",style:{width:360},children:o.jsx(e,{})}),k={title:"Design System/Mail/ListResultHeader",component:c,parameters:{layout:"centered"},decorators:[p]},r={args:{query:"invoice",count:{kind:"exact",value:1284}}},t={args:{query:"quarterly reconciliation",count:{kind:"exact",value:1}}},n={args:{query:"zzzz",count:{kind:"exact",value:0}}},a={args:{query:"invoice",count:{kind:"unknown"}}},s={args:{query:"consolidated quarterly reconciliation of the shared drive migration",count:{kind:"exact",value:42}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    query: "invoice",
    count: {
      kind: "exact",
      value: 1284
    }
  }
}`,...r.parameters?.docs?.source},description:{story:`The count the server answered for the whole match set. It is the total, not
the length of the pages loaded, so it does not climb as the reader scrolls.`,...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    query: "quarterly reconciliation",
    count: {
      kind: "exact",
      value: 1
    }
  }
}`,...t.parameters?.docs?.source},description:{story:"One match reads in the singular.",...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    query: "zzzz",
    count: {
      kind: "exact",
      value: 0
    }
  }
}`,...n.parameters?.docs?.source},description:{story:"A search that matched nothing states the zero rather than dropping to no number.",...n.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    query: "invoice",
    count: {
      kind: "unknown"
    }
  }
}`,...a.parameters?.docs?.source},description:{story:`No number at all: the count was not requested, has not arrived, or the
criteria carry an off-row term the server will not count exactly. The header
still names what the list is showing — it never substitutes a page length and
never falls back to zero.`,...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    query: "consolidated quarterly reconciliation of the shared drive migration",
    count: {
      kind: "exact",
      value: 42
    }
  }
}`,...s.parameters?.docs?.source},description:{story:"A long query keeps the number readable rather than pushing it off the line.",...s.parameters?.docs?.description}}};const f=["ExactCount","SingleResult","NoResults","CountUnknown","LongQuery"];export{a as CountUnknown,r as ExactCount,s as LongQuery,n as NoResults,t as SingleResult,f as __namedExportsOrder,k as default};
