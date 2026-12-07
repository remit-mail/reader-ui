import{S as o}from"./search-conversion-notice-DnK57qrP.js";import"./iframe-DcQUd8TX.js";import"./preload-helper-PPVm8Dsz.js";import"./folder-input-Bgoaw3Uf.js";import"./createLucideIcon-cebxmw7o.js";import"./info-BM0eFF_l.js";const p={title:"Design System/Filters/Search conversion notice",component:o,parameters:{layout:"centered"}},e={args:{notice:{scopedOutFolder:"Archive"}}},r={args:{notice:{droppedFacets:["Has attachment","Unread","Before 2026-01-01"]}}},t={args:{notice:{scopedOutFolder:"Archive",droppedFacets:["Has attachment","Before 2026-01-01"]}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    notice: {
      scopedOutFolder: "Archive"
    }
  }
}`,...e.parameters?.docs?.source},description:{story:"A folder-scoped search: the filter cannot be pinned to the folder.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    notice: {
      droppedFacets: ["Has attachment", "Unread", "Before 2026-01-01"]
    }
  }
}`,...r.parameters?.docs?.source},description:{story:"Attribute facets that are not filter conditions, named rather than dropped silently.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    notice: {
      scopedOutFolder: "Archive",
      droppedFacets: ["Has attachment", "Before 2026-01-01"]
    }
  }
}`,...t.parameters?.docs?.source},description:{story:"Everything a rich search carried that the filter cannot.",...t.parameters?.docs?.description}}};const m=["FolderScopedOut","DroppedFacets","Everything"];export{r as DroppedFacets,t as Everything,e as FolderScopedOut,m as __namedExportsOrder,p as default};
