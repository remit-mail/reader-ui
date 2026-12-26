import{j as e,r as u}from"./iframe-CupnK-LR.js";import{r as h}from"./useTransitionStatus-CWLIKhNz.js";import{c as g}from"./cn-9uPUWyqs.js";import{D as v}from"./layout-breakpoints-BWoFgwen.js";import{u as f}from"./overlay-scope-CKKTfPOi.js";import{u as x}from"./use-match-media-jCA04E1P.js";import{N as d,A as b}from"./notice-place-CvJ6_FIs.js";import{R as y}from"./RightPanel-BFk7Dsp0.js";import{S}from"./Sheet-KXT8gwS-.js";import{D as w,a as j}from"./DialogRoot-CwcdkncA.js";import{D as k}from"./DialogTitle-BkIqNdg-.js";const N='a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable]:not([contenteditable="false"])';function R(a){return[...a.querySelectorAll(N)].find(t=>{if(Number(t.getAttribute("tabindex")??0)<0||t.matches(":disabled")||t.closest("[inert], [hidden], [aria-hidden='true']"))return!1;const{display:n,visibility:r}=getComputedStyle(t);return n!=="none"&&r!=="hidden"})}function T({open:a,phone:t,...n}){const r=x(v);return t==="sheet"&&!r?e.jsx(P,{open:a,...n}):a?e.jsx(D,{...n}):null}function P(a){const[t,n]=u.useState(a.open);return a.open&&!t&&n(!0),t?e.jsx(q,{...a,onClosed:()=>n(!1)}):null}function q({onClosed:a,...t}){const{open:n,onClose:r,answers:s}=t,o=u.useRef(t);n&&(o.current=t);const{title:m,description:i,initialFocus:p,footer:l,children:c}=o.current;return f({id:"side-panel",open:n,answers:{back:r,...s}}),h.createPortal(e.jsx("div",{className:"pointer-events-none fixed inset-0 z-50 has-[[data-notice-place]:not(:empty)]:**:[[role=dialog]]:max-h-[65%]",children:e.jsx(S,{title:m,open:n,onClose:r,onClosed:a,initialFocus:p,actions:e.jsx(d,{className:b}),children:e.jsxs("div",{className:"flex flex-col gap-4 px-2",children:[i&&e.jsx("p",{className:"text-sm text-muted-foreground",children:i}),c,l&&e.jsx("div",{className:"flex flex-wrap gap-2",children:l})]})})}),document.body)}function D({onClose:a,title:t,description:n,width:r,fill:s=!1,initialFocus:o,answers:m,footer:i,children:p}){const l=u.useRef(null),c=u.useRef(null);return f({id:"side-panel",open:!0,answers:{back:a,...m}}),e.jsx(w,{open:!0,modal:"trap-focus",disablePointerDismissal:!0,children:e.jsx(k,{children:e.jsx(j,{ref:c,"aria-label":t,"aria-modal":"true",initialFocus:()=>o?.current??(l.current&&R(l.current))??c.current,className:"safe-area-frame fixed inset-0 z-50 flex outline-none max-[28rem]:bg-card",children:e.jsx("div",{className:"@container relative flex-1 wrap-break-word [&_aside>header>button]:-m-1.5 [&_aside>header>button]:size-11 desktop:[&_aside>header>button]:m-0 desktop:[&_aside>header>button]:size-8",children:e.jsx(y,{title:t,description:n,width:r,collapsible:!1,onClose:a,children:e.jsxs("div",{ref:l,className:g("flex flex-1 flex-col",s?"-mx-6 -mb-6 min-h-0 overflow-hidden":"gap-4"),children:[s&&e.jsx(d,{className:"order-last"}),p,i?e.jsxs("div",{className:"sticky -bottom-6 -mx-6 mt-auto -mb-6 flex flex-wrap gap-2 bg-card px-6 py-4",children:[e.jsx(d,{className:"-mx-6 basis-[calc(100%+3rem)]"}),i]}):!s&&e.jsx(d,{inScroller:!0,className:"bg-card"})]})})})})})})}T.__docgenInfo={description:`Fabric's right-hand panel over the page that opened it: an edit or a question
the page waits for. It holds the focus and the keyboard while it is open, so
it does not collapse, and only one can be in front.`,methods:[],displayName:"SidePanel",props:{open:{required:!0,tsType:{name:"boolean"},description:""},onClose:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},title:{required:!0,tsType:{name:"string"},description:""},description:{required:!1,tsType:{name:"string"},description:""},width:{required:!1,tsType:{name:"union",raw:'"third" | "two-thirds"',elements:[{name:"literal",value:'"third"'},{name:"literal",value:'"two-thirds"'}]},description:""},phone:{required:!1,tsType:{name:"union",raw:'"page" | "sheet"',elements:[{name:"literal",value:'"page"'},{name:"literal",value:'"sheet"'}]},description:"A phone shows a full page, or a sheet for something brief."},fill:{required:!1,tsType:{name:"boolean"},description:"The content scrolls itself and reaches the panel's edges."},initialFocus:{required:!1,tsType:{name:"RefObject",elements:[{name:"union",raw:"HTMLElement | null",elements:[{name:"HTMLElement"},{name:"null"}]}],raw:"RefObject<HTMLElement | null>"},description:`What takes the focus first. Without it that is the panel's first control,
or a phone sheet itself, which raises no keyboard.`},answers:{required:!1,tsType:{name:"Partial",elements:[{name:"Record",elements:[{name:"union",raw:`| "focusNext"
| "focusPrevious"
| "focusFirst"
| "focusLast"
| "openFocused"
| "back"
// selection
| "toggleSelect"
| "extendSelectDown"
| "extendSelectUp"
| "selectAll"
// message verbs (focused row / selection)
| "reply"
| "replyAll"
| "forward"
| "delete"
| "toggleStar"
| "toggleRead"
// sender verbs
| "muteSender"
| "blockSender"
| "vipSender"
| "markJunk"
// view
| "toggleIntelligence"
| "toggleDensity"
// global
| "focusSearch"
| "compose"
| "help"
// go-to sequences (g then …)
| "goInbox"
| "goSent"
| "goFlagged"
| "goSettings"`,elements:[{name:"literal",value:'"focusNext"'},{name:"literal",value:'"focusPrevious"'},{name:"literal",value:'"focusFirst"'},{name:"literal",value:'"focusLast"'},{name:"literal",value:'"openFocused"'},{name:"literal",value:'"back"'},{name:"literal",value:'"toggleSelect"'},{name:"literal",value:'"extendSelectDown"'},{name:"literal",value:'"extendSelectUp"'},{name:"literal",value:'"selectAll"'},{name:"literal",value:'"reply"'},{name:"literal",value:'"replyAll"'},{name:"literal",value:'"forward"'},{name:"literal",value:'"delete"'},{name:"literal",value:'"toggleStar"'},{name:"literal",value:'"toggleRead"'},{name:"literal",value:'"muteSender"'},{name:"literal",value:'"blockSender"'},{name:"literal",value:'"vipSender"'},{name:"literal",value:'"markJunk"'},{name:"literal",value:'"toggleIntelligence"'},{name:"literal",value:'"toggleDensity"'},{name:"literal",value:'"focusSearch"'},{name:"literal",value:'"compose"'},{name:"literal",value:'"help"'},{name:"literal",value:'"goInbox"'},{name:"literal",value:'"goSent"'},{name:"literal",value:'"goFlagged"'},{name:"literal",value:'"goSettings"'}]},{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}}],raw:"Record<TriageAction, () => void>"}],raw:"Partial<Record<TriageAction, () => void>>"},description:`Shortcuts the panel keeps serving besides Escape: the key that opened it
closes it. Every other key stays with the page behind.`},footer:{required:!1,tsType:{name:"ReactNode"},description:"Actions that stay in view at the foot of the panel."},children:{required:!1,tsType:{name:"ReactNode"},description:""}}};export{T as S};
