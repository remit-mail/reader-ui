import{r as p,j as d,R as u}from"./iframe-CupnK-LR.js";import{B as V}from"./button-DpGhY1ZP.js";import{c as M}from"./cn-9uPUWyqs.js";import{a as G,r as J,s as K,b as Q}from"./pane-CLwQT48q.js";import{P as Z,a as ee}from"./panel-left-open-FJiPmSI6.js";import{S as ne}from"./spinner-dlqP9a-N.js";import{c as te}from"./createLucideIcon-DFQQEYhr.js";const F={name:"arrow-down",size:24,node:[["path",{d:"M12 5v14",key:"s699le"}],["path",{d:"m19 12-7 7-7-7",key:"1idqje"}]]};F.node;const re=te(F);function oe({listTitle:e,name:n,defaultListWidth:l,minListWidth:s,list:r,item:i,empty:f}){const[a,o]=p.useState(()=>G(n)),m=p.useRef(null),R=p.useRef(null),T=v=>{Q(n,v),o(v)};return p.useEffect(()=>{if(a)return;const v=m.current;return J(R.current,{name:n,edge:"end",min:s,max:()=>v.parentElement.clientWidth/2,width:()=>v.getBoundingClientRect().width,apply:k=>v.style.setProperty("--list-w",`${k}px`)})},[a,n,s]),d.jsxs("div",{className:"flex h-full min-h-0",children:[d.jsxs("section",{ref:m,"aria-label":e,style:{"--list-w":`${K(n)??l}px`},className:M("relative flex min-h-0 w-full flex-col desktop:shrink-0",a?"desktop:w-12 desktop:items-center":"desktop:w-[min(var(--list-w),50%)]",i!==null&&"hidden desktop:flex"),children:[d.jsxs("div",{className:M("hidden h-10 shrink-0 items-center gap-2 px-4 desktop:flex",a&&"px-0"),children:[!a&&d.jsx("h2",{className:"min-w-0 flex-1 truncate font-label text-sm",children:e}),d.jsx(V,{variant:"ghost",size:"icon-sm","aria-label":a?`Expand ${e}`:`Collapse ${e}`,"aria-expanded":!a,onClick:()=>T(!a),children:a?d.jsx(Z,{}):d.jsx(ee,{})})]}),d.jsx("div",{className:M("flex min-h-0 flex-1 flex-col",a&&"desktop:hidden"),children:r}),!a&&d.jsx("div",{ref:R,role:"separator","aria-orientation":"vertical","aria-label":`Resize ${e}`,tabIndex:0,className:"pane-handle -right-1 hidden desktop:block"})]}),d.jsx("div",{className:M("min-h-0 min-w-0 flex-1 overflow-y-auto bg-card desktop:rounded-tl-xl",i===null&&"hidden desktop:block"),children:i??f})]})}oe.__docgenInfo={description:"",methods:[],displayName:"ThreeColumn",props:{listTitle:{required:!0,tsType:{name:"string"},description:""},name:{required:!0,tsType:{name:"string"},description:""},defaultListWidth:{required:!0,tsType:{name:"number"},description:""},minListWidth:{required:!0,tsType:{name:"number"},description:""},list:{required:!0,tsType:{name:"ReactNode"},description:""},item:{required:!0,tsType:{name:"union",raw:"ReactNode | null",elements:[{name:"ReactNode"},{name:"null"}]},description:""},empty:{required:!0,tsType:{name:"ReactNode"},description:""}}};var P;(function(e){e[e.UP=-1]="UP",e[e.DOWN=1]="DOWN"})(P||(P={}));function ie(e){var n=getComputedStyle(e).overflowY;return e===document.scrollingElement&&n==="visible"?!0:!(n!=="scroll"&&n!=="auto")}function le(e,n){if(!ie(e))return!1;if(n===P.DOWN){var l=e.scrollTop+e.clientHeight;return l<e.scrollHeight}if(n===P.UP)return e.scrollTop>0;throw new Error("unsupported direction")}function $(e,n){return le(e,n)?!0:e.parentElement==null?!1:$(e.parentElement,n)}function H(e,n){n===void 0&&(n={});var l=n.insertAt;if(!(!e||typeof document>"u")){var s=document.head||document.getElementsByTagName("head")[0],r=document.createElement("style");r.type="text/css",l==="top"&&s.firstChild?s.insertBefore(r,s.firstChild):s.appendChild(r),r.styleSheet?r.styleSheet.cssText=e:r.appendChild(document.createTextNode(e))}}var se=`.lds-ellipsis {
  display: inline-block;
  position: relative;
  width: 64px;
  height: 64px;
}

.lds-ellipsis div {
  position: absolute;
  top: 27px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: rgb(54, 54, 54);
  animation-timing-function: cubic-bezier(0, 1, 1, 0);
}

.lds-ellipsis div:nth-child(1) {
  left: 6px;
  animation: lds-ellipsis1 0.6s infinite;
}

.lds-ellipsis div:nth-child(2) {
  left: 6px;
  animation: lds-ellipsis2 0.6s infinite;
}

.lds-ellipsis div:nth-child(3) {
  left: 26px;
  animation: lds-ellipsis2 0.6s infinite;
}

.lds-ellipsis div:nth-child(4) {
  left: 45px;
  animation: lds-ellipsis3 0.6s infinite;
}

@keyframes lds-ellipsis1 {
  0% {
    transform: scale(0);
  }
  100% {
    transform: scale(1);
  }
}
@keyframes lds-ellipsis3 {
  0% {
    transform: scale(1);
  }
  100% {
    transform: scale(0);
  }
}
@keyframes lds-ellipsis2 {
  0% {
    transform: translate(0, 0);
  }
  100% {
    transform: translate(19px, 0);
  }
}`;H(se);var ae=function(){return u.createElement("div",{className:"lds-ellipsis"},u.createElement("div",null),u.createElement("div",null),u.createElement("div",null),u.createElement("div",null))},ce=function(){return u.createElement("div",null,u.createElement("p",null,"↧  pull to refresh  ↧"))},de=`.ptr,
.ptr__children {
  height: 100%;
  width: 100%;
  overflow: hidden;
  -webkit-overflow-scrolling: touch;
  position: relative;
}

.ptr.ptr--fetch-more-treshold-breached .ptr__fetch-more {
  display: block;
}

.ptr__fetch-more {
  display: none;
}

/**
  * Pull down transition 
  */
.ptr__children,
.ptr__pull-down {
  transition: transform 0.2s cubic-bezier(0, 0, 0.31, 1);
}

.ptr__pull-down {
  position: absolute;
  overflow: hidden;
  left: 0;
  right: 0;
  top: 0;
  visibility: hidden;
}
.ptr__pull-down > div {
  display: none;
}

.ptr--dragging {
  /**
    * Hide PullMore content is treshold breached
    */
}
.ptr--dragging.ptr--pull-down-treshold-breached .ptr__pull-down--pull-more {
  display: none;
}
.ptr--dragging {
  /**
    * Otherwize, display content
    */
}
.ptr--dragging .ptr__pull-down--pull-more {
  display: block;
}

.ptr--pull-down-treshold-breached {
  /**
    * Force opacity to 1 is pull down trashold breached
    */
}
.ptr--pull-down-treshold-breached .ptr__pull-down {
  opacity: 1 !important;
}
.ptr--pull-down-treshold-breached {
  /**
    * And display loader
    */
}
.ptr--pull-down-treshold-breached .ptr__pull-down--loading {
  display: block;
}

.ptr__loader {
  margin: 0 auto;
  text-align: center;
}`;H(de);var ue=function(e){var n=e.isPullable,l=n===void 0?!0:n,s=e.canFetchMore,r=s===void 0?!1:s,i=e.onRefresh,f=e.onFetchMore,a=e.refreshingContent,o=a===void 0?u.createElement(ae,null):a,m=e.pullingContent,R=m===void 0?u.createElement(ce,null):m,T=e.children,v=e.pullDownThreshold,k=v===void 0?67:v,A=e.fetchMoreThreshold,S=A===void 0?100:A,q=e.maxPullDownDistance,D=q===void 0?95:q,Y=e.resistance,W=Y===void 0?1:Y,O=e.backgroundColor,B=e.className,U=B===void 0?"":B,h=p.useRef(null),c=p.useRef(null),w=p.useRef(null),X=p.useRef(null),C=!1,L=!1,x=!1,b=0,E=0;p.useEffect(function(){if(!(!l||!c||!c.current)){var t=c.current;return t.addEventListener("touchstart",N,{passive:!0}),t.addEventListener("mousedown",N),t.addEventListener("touchmove",j,{passive:!1}),t.addEventListener("mousemove",j),window.addEventListener("scroll",z),t.addEventListener("touchend",_),t.addEventListener("mouseup",_),document.body.addEventListener("mouseleave",_),function(){t.removeEventListener("touchstart",N),t.removeEventListener("mousedown",N),t.removeEventListener("touchmove",j),t.removeEventListener("mousemove",j),window.removeEventListener("scroll",z),t.removeEventListener("touchend",_),t.removeEventListener("mouseup",_),document.body.removeEventListener("mouseleave",_)}}},[T,l,i,k,D,r,S]),p.useEffect(function(){var t;if(!((t=h)===null||t===void 0)&&t.current){var g=h.current.classList.contains("ptr--fetch-more-treshold-breached");g||r&&I()<S&&f&&(h.current.classList.add("ptr--fetch-more-treshold-breached"),L=!0,f().then(y).catch(y))}},[r,T]);var I=function(){if(!c||!c.current)return-1;var t=window.scrollY,g=c.current.scrollHeight;return g-t-window.innerHeight},y=function(){requestAnimationFrame(function(){c.current&&(c.current.style.overflowX="hidden",c.current.style.overflowY="auto",c.current.style.transform="unset"),w.current&&(w.current.style.opacity="0"),h.current&&(h.current.classList.remove("ptr--pull-down-treshold-breached"),h.current.classList.remove("ptr--dragging"),h.current.classList.remove("ptr--fetch-more-treshold-breached")),C&&(C=!1),L&&(L=!1)})},N=function(t){x=!1,t instanceof MouseEvent&&(b=t.pageY),window.TouchEvent&&t instanceof TouchEvent&&(b=t.touches[0].pageY),E=b,!(t.type==="touchstart"&&$(t.target,P.UP))&&(c.current.getBoundingClientRect().top<0||(x=!0))},j=function(t){if(x){if(window.TouchEvent&&t instanceof TouchEvent?E=t.touches[0].pageY:E=t.pageY,h.current.classList.add("ptr--dragging"),E<b){x=!1;return}t.cancelable&&t.preventDefault();var g=Math.min((E-b)/W,D);g>=k&&(x=!0,C=!0,h.current.classList.remove("ptr--dragging"),h.current.classList.add("ptr--pull-down-treshold-breached")),!(g>=D)&&(w.current.style.opacity=(g/65).toString(),c.current.style.overflow="visible",c.current.style.transform="translate(0px, "+g+"px)",w.current.style.visibility="visible")}},z=function(t){L||r&&I()<S&&f&&(L=!0,h.current.classList.add("ptr--fetch-more-treshold-breached"),f().then(y).catch(y))},_=function(){if(x=!1,b=0,E=0,!C){w.current&&(w.current.style.visibility="hidden"),y();return}c.current&&(c.current.style.overflow="visible",c.current.style.transform="translate(0px, "+k+"px)"),i().then(y).catch(y)};return u.createElement("div",{className:"ptr "+U,style:{backgroundColor:O},ref:h},u.createElement("div",{className:"ptr__pull-down",ref:w},u.createElement("div",{className:"ptr__loader ptr__pull-down--loading"},o),u.createElement("div",{className:"ptr__pull-down--pull-more"},R)),u.createElement("div",{className:"ptr__children",ref:c},T,u.createElement("div",{className:"ptr__fetch-more",ref:X},u.createElement("div",{className:"ptr__loader ptr__fetch-more--loading"},o))))};function pe({onRefresh:e,children:n}){return d.jsx(ue,{onRefresh:e,backgroundColor:"transparent",pullingContent:d.jsx("div",{className:"flex justify-center py-3 text-muted-foreground",children:d.jsx(re,{className:"size-5","aria-hidden":"true"})}),refreshingContent:d.jsx("div",{className:"flex justify-center py-3",children:d.jsx(ne,{})}),children:d.jsx(d.Fragment,{children:n})})}pe.__docgenInfo={description:"",methods:[],displayName:"PullToRefresh",props:{onRefresh:{required:!0,tsType:{name:"signature",type:"function",raw:"() => Promise<unknown>",signature:{arguments:[],return:{name:"Promise",elements:[{name:"unknown"}],raw:"Promise<unknown>"}}},description:""},children:{required:!0,tsType:{name:"ReactNode"},description:""}}};const fe=500,he=36,me=10,ve=e=>{const n=new AbortController;let l=!1;const s=new Set([-1]),r={capture:!0,signal:n.signal};document.addEventListener("click",i=>{i.pointerId!==e&&(!l||s.has(i.pointerId))||(i.preventDefault(),i.stopPropagation(),n.abort())},r),document.addEventListener("pointerup",i=>l||=i.pointerId===e,r),document.addEventListener("pointerdown",i=>l?n.abort():s.add(i.pointerId),r),document.addEventListener("pointercancel",i=>i.pointerId===e&&n.abort(),r)};function Te({onLongPress:e,disabled:n=!1}){const l=p.useRef(void 0),s=p.useRef({pointerId:-1,x:0,y:0}),r=p.useRef(0),i=p.useRef(!1);p.useEffect(()=>()=>clearTimeout(l.current),[]);const f=()=>{clearTimeout(l.current),l.current=void 0},a=({pointerId:o},m)=>{f(),r.current=m,l.current=setTimeout(()=>{l.current=void 0,ve(o),e()},fe)};return{longPressProps:{onPointerDown:o=>{i.current=o.pointerType==="touch",!(n||o.button!==0||!o.isPrimary)&&(s.current={pointerId:o.pointerId,x:o.clientX,y:o.clientY},a(o,0))},onPointerMove:o=>{if(l.current===void 0||o.pointerId!==s.current.pointerId)return;if(!(o.buttons&1))return f();const m=Math.hypot(o.clientX-s.current.x,o.clientY-s.current.y);m>he?f():m>r.current+me&&a(o,m)},onPointerUp:f,onPointerLeave:f,onPointerCancel:f,onContextMenu:o=>{!n&&i.current&&o.preventDefault()}}}}export{pe as P,oe as T,Te as u};
