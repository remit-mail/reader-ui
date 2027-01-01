import{r as o,j as e}from"./iframe-wrmODriB.js";import{r as h}from"./stateAttributesMapping-D--T85Cb.js";import{c as g}from"./cn-9uPUWyqs.js";import{D as v}from"./layout-breakpoints-B9fiK4Ag.js";import{a as f}from"./overlay-scope-CbKwjTvH.js";import{u as x}from"./use-match-media-BpMfV3et.js";import{N as u,A as b}from"./notice-place-DAi8IUt5.js";import{R as y}from"./RightPanel-BdzWwm40.js";import{S}from"./Sheet-CdfZaET2.js";import{D as w,a as j}from"./DialogRoot-DAF3UKF_.js";import{D as k}from"./DialogTitle-fEnEoRqh.js";const T='a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable]:not([contenteditable="false"])';function N(a){return[...a.querySelectorAll(T)].find(t=>{if(Number(t.getAttribute("tabindex")??0)<0||t.matches(":disabled")||t.closest("[inert], [hidden], [aria-hidden='true']"))return!1;const{display:n,visibility:l}=getComputedStyle(t);return n!=="none"&&l!=="hidden"})}const R=o.createContext(void 0);function P({open:a,phone:t,isPlace:n=!1,...l}){const r=x(v),s=o.useContext(R);return t==="sheet"&&!r?e.jsx(q,{open:a,...l}):a?e.jsxs(e.Fragment,{children:[s&&!r&&!n&&e.jsx(s,{onClose:l.onClose}),e.jsx(E,{...l})]}):null}function q(a){const[t,n]=o.useState(a.open);return a.open&&!t&&n(!0),t?e.jsx(D,{...a,onClosed:()=>n(!1)}):null}function D({onClosed:a,...t}){const{open:n,onClose:l,answers:r}=t,s=o.useRef(t);n&&(s.current=t);const{title:m,description:c,initialFocus:p,footer:i,children:d}=s.current;return f({id:"side-panel",open:n,answers:{back:l,...r}}),h.createPortal(e.jsx("div",{className:"pointer-events-none fixed inset-0 z-50 has-[[data-notice-place]:not(:empty)]:**:[[role=dialog]]:max-h-[65%]",children:e.jsx(S,{title:m,open:n,onClose:l,onClosed:a,initialFocus:p,actions:e.jsx(u,{className:b}),children:e.jsxs("div",{className:"flex flex-col gap-4 px-2",children:[c&&e.jsx("p",{className:"text-sm text-muted-foreground",children:c}),d,i&&e.jsx("div",{className:"flex flex-wrap gap-2",children:i})]})})}),document.body)}function E({onClose:a,title:t,description:n,width:l,fill:r=!1,initialFocus:s,answers:m,footer:c,children:p}){const i=o.useRef(null),d=o.useRef(null);return f({id:"side-panel",open:!0,answers:{back:a,...m}}),e.jsx(w,{open:!0,modal:"trap-focus",disablePointerDismissal:!0,children:e.jsx(k,{children:e.jsx(j,{ref:d,"aria-label":t,"aria-modal":"true",initialFocus:()=>s?.current??(i.current&&N(i.current))??d.current,className:"safe-area-frame fixed inset-0 z-50 flex outline-none max-[28rem]:bg-card",children:e.jsx("div",{className:"@container relative flex-1 wrap-break-word [&_aside>header>button]:-m-1.5 [&_aside>header>button]:size-11 desktop:[&_aside>header>button]:m-0 desktop:[&_aside>header>button]:size-8",children:e.jsx(y,{title:t,description:n,width:l,collapsible:!1,onClose:a,children:e.jsxs("div",{ref:i,className:g("flex flex-1 flex-col",r?"-mx-6 -mb-6 min-h-0 overflow-hidden":"gap-4"),children:[r&&e.jsx(u,{className:"order-last"}),p,c?e.jsxs("div",{className:"sticky -bottom-6 -mx-6 mt-auto -mb-6 flex flex-wrap gap-2 bg-card px-6 py-4",children:[e.jsx(u,{className:"-mx-6 basis-[calc(100%+3rem)]"}),c]}):!r&&e.jsx(u,{inScroller:!0,className:"bg-card"})]})})})})})})}P.__docgenInfo={description:`Fabric's right-hand panel over the page that opened it: an edit or a question
the page waits for. It holds the focus and the keyboard while it is open, so
it does not collapse, and only one can be in front.`,methods:[],displayName:"SidePanel",props:{open:{required:!0,tsType:{name:"boolean"},description:""},onClose:{required:!0,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},title:{required:!0,tsType:{name:"string"},description:""},description:{required:!1,tsType:{name:"string"},description:""},width:{required:!1,tsType:{name:"union",raw:'"third" | "two-thirds"',elements:[{name:"literal",value:'"third"'},{name:"literal",value:'"two-thirds"'}]},description:""},phone:{required:!1,tsType:{name:"union",raw:'"page" | "sheet"',elements:[{name:"literal",value:'"page"'},{name:"literal",value:'"sheet"'}]},description:"A phone shows a full page, or a sheet for something brief."},isPlace:{required:!1,tsType:{name:"boolean"},description:"The panel has an address of its own, so Back leaves it already.",defaultValue:{value:"false",computed:!1}},fill:{required:!1,tsType:{name:"boolean"},description:"The content scrolls itself and reaches the panel's edges."},initialFocus:{required:!1,tsType:{name:"RefObject",elements:[{name:"union",raw:"HTMLElement | null",elements:[{name:"HTMLElement"},{name:"null"}]}],raw:"RefObject<HTMLElement | null>"},description:`What takes the focus first. Without it that is the panel's first control,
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
closes it. Every other key stays with the page behind.`},footer:{required:!1,tsType:{name:"ReactNode"},description:"Actions that stay in view at the foot of the panel."},children:{required:!1,tsType:{name:"ReactNode"},description:""}}};export{P as S};
