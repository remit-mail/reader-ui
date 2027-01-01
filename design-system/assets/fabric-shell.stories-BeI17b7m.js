import{r as c,j as e,R as u}from"./iframe-wrmODriB.js";import{R as me}from"./RightPanel-BdzWwm40.js";import{S as he}from"./Sheet-CdfZaET2.js";import{T as fe}from"./TabBar-DAMi7EQF.js";import{B as b}from"./button-C3pL_-zL.js";import{c as W}from"./cn-9uPUWyqs.js";import{a as ve,r as ge,s as xe,b as we}from"./pane-CLwQT48q.js";import{P as be,a as ye}from"./panel-left-open-BeAu1bLJ.js";import{W as re}from"./Wizard-Cdos4wDK.js";import{D as Te,a as je,b as Pe,e as ee}from"./dropdown-menu-qqZqVT7a.js";import{E as Se,a as Ee,c as Ce}from"./empty-DISn1LlA.js";import{P as Ne,a as Le,b as _e,c as Re,d as ke}from"./popover-D7rKM9U8.js";import{S as De}from"./spinner-Cd93wy3k.js";import{c as Me}from"./createLucideIcon-r-G-k1tZ.js";import{S as Ae}from"./swipeable-row-CXSB3ceE.js";import{c as Ie,T as ze,a as Fe,b as We}from"./tooltip-DqNm4pga.js";import{u as Be}from"./use-swipe-navigation-BIMpsWbT.js";import{A as ne}from"./archive-AistZemy.js";import{T as te}from"./trash-BOTUFfr_.js";import{I as Oe}from"./inbox-FgrH2rNO.js";import{P as qe}from"./pencil-nEJv0u4R.js";import{M as He}from"./mail-Dp0y4tWB.js";import{C as Ye}from"./calendar-CJz4o8-C.js";import"./preload-helper-PPVm8Dsz.js";import"./x-ceSAjDBL.js";import"./FloatingRootStore-BA21whmY.js";import"./stateAttributesMapping-D--T85Cb.js";import"./useButton-4f5BQkbv.js";import"./useRenderElement-j4MJjc1F.js";import"./formatErrorMessage-ChoxhDD1.js";import"./index-DRubCVoR.js";import"./useOnMount-Cq9AWpC8.js";import"./reason-parts-_Kal8T7D.js";import"./visuallyHidden-BsIGJQ4u.js";import"./composite-Bm-A_iuB.js";import"./owner-CvMgaIeV.js";import"./useTimeout-CCzm40A2.js";import"./useControlled-DINU6rKk.js";import"./DialogTitle-fEnEoRqh.js";import"./inertValue-BmLeUZ14.js";import"./useScrollLock-Cejt4QBI.js";import"./store-BBjBW6EH.js";import"./clamp-DyuOe9kr.js";import"./scrollable-Dj0svvp-.js";import"./composite-DDjo2qYd.js";import"./chevron-up-KJemHYrQ.js";import"./useOpenInteractionType-CBpKvQii.js";import"./useValueChanged-BhDj7db-.js";import"./usePopupHandleStore-D8BtvUq6.js";import"./index-BFE4cMjq.js";import"./circle-alert-BJYr61ie.js";import"./check-C2zXITCu.js";import"./chevron-right-CpQ_qf9R.js";import"./DirectionContext-CdUgSuM5.js";import"./getHighlightReason-5KoF8IGt.js";import"./getPseudoElementBounds-BW5tcosR.js";import"./CompositeList-CNNy3XjV.js";import"./safePolygon-DBfXBePb.js";import"./CompositeItem-C6HWb6GF.js";import"./useCompositeItem-DZwW_5ck.js";import"./usePositioner-CW6GjuD9.js";import"./ToolbarRootContext-DT2Fq9n9.js";import"./loader-circle-ml-O-Y8j.js";const oe={name:"arrow-down",size:24,node:[["path",{d:"M12 5v14",key:"s699le"}],["path",{d:"m19 12-7 7-7-7",key:"1idqje"}]]};oe.node;const Ue=Me(oe);function se({listTitle:r,name:n,defaultListWidth:o,minListWidth:s,list:i,item:a,empty:m}){const[d,l]=c.useState(()=>ve(n)),f=c.useRef(null),A=c.useRef(null),E=v=>{we(n,v),l(v)};return c.useEffect(()=>{if(d)return;const v=f.current;return ge(A.current,{name:n,edge:"end",min:s,max:()=>v.parentElement.clientWidth/2,width:()=>v.getBoundingClientRect().width,apply:C=>v.style.setProperty("--list-w",`${C}px`)})},[d,n,s]),e.jsxs("div",{className:"flex h-full min-h-0",children:[e.jsxs("section",{ref:f,"aria-label":r,style:{"--list-w":`${xe(n)??o}px`},className:W("relative flex min-h-0 w-full flex-col desktop:shrink-0",d?"desktop:w-12 desktop:items-center":"desktop:w-[min(var(--list-w),50%)]",a!==null&&"hidden desktop:flex"),children:[e.jsxs("div",{className:W("hidden h-10 shrink-0 items-center gap-2 px-4 desktop:flex",d&&"px-0"),children:[!d&&e.jsx("h2",{className:"min-w-0 flex-1 truncate font-label text-sm",children:r}),e.jsx(b,{variant:"ghost",size:"icon-sm","aria-label":d?`Expand ${r}`:`Collapse ${r}`,"aria-expanded":!d,onClick:()=>E(!d),children:d?e.jsx(be,{}):e.jsx(ye,{})})]}),e.jsx("div",{className:W("flex min-h-0 flex-1 flex-col",d&&"desktop:hidden"),children:i}),!d&&e.jsx("div",{ref:A,role:"separator","aria-orientation":"vertical","aria-label":`Resize ${r}`,tabIndex:0,className:"pane-handle -right-1 hidden desktop:block"})]}),e.jsx("div",{className:W("min-h-0 min-w-0 flex-1 overflow-y-auto bg-card desktop:rounded-tl-xl",a===null&&"hidden desktop:block"),children:a??m})]})}se.__docgenInfo={description:"",methods:[],displayName:"ThreeColumn",props:{listTitle:{required:!0,tsType:{name:"string"},description:""},name:{required:!0,tsType:{name:"string"},description:""},defaultListWidth:{required:!0,tsType:{name:"number"},description:""},minListWidth:{required:!0,tsType:{name:"number"},description:""},list:{required:!0,tsType:{name:"ReactNode"},description:""},item:{required:!0,tsType:{name:"union",raw:"ReactNode | null",elements:[{name:"ReactNode"},{name:"null"}]},description:""},empty:{required:!0,tsType:{name:"ReactNode"},description:""}}};var D;(function(r){r[r.UP=-1]="UP",r[r.DOWN=1]="DOWN"})(D||(D={}));function $e(r){var n=getComputedStyle(r).overflowY;return r===document.scrollingElement&&n==="visible"?!0:!(n!=="scroll"&&n!=="auto")}function Xe(r,n){if(!$e(r))return!1;if(n===D.DOWN){var o=r.scrollTop+r.clientHeight;return o<r.scrollHeight}if(n===D.UP)return r.scrollTop>0;throw new Error("unsupported direction")}function ie(r,n){return Xe(r,n)?!0:r.parentElement==null?!1:ie(r.parentElement,n)}function ae(r,n){n===void 0&&(n={});var o=n.insertAt;if(!(!r||typeof document>"u")){var s=document.head||document.getElementsByTagName("head")[0],i=document.createElement("style");i.type="text/css",o==="top"&&s.firstChild?s.insertBefore(i,s.firstChild):s.appendChild(i),i.styleSheet?i.styleSheet.cssText=r:i.appendChild(document.createTextNode(r))}}var Ge=`.lds-ellipsis {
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
}`;ae(Ge);var Je=function(){return u.createElement("div",{className:"lds-ellipsis"},u.createElement("div",null),u.createElement("div",null),u.createElement("div",null),u.createElement("div",null))},Ke=function(){return u.createElement("div",null,u.createElement("p",null,"↧  pull to refresh  ↧"))},Qe=`.ptr,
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
}`;ae(Qe);var Ve=function(r){var n=r.isPullable,o=n===void 0?!0:n,s=r.canFetchMore,i=s===void 0?!1:s,a=r.onRefresh,m=r.onFetchMore,d=r.refreshingContent,l=d===void 0?u.createElement(Je,null):d,f=r.pullingContent,A=f===void 0?u.createElement(Ke,null):f,E=r.children,v=r.pullDownThreshold,C=v===void 0?67:v,G=r.fetchMoreThreshold,$=G===void 0?100:G,J=r.maxPullDownDistance,X=J===void 0?95:J,K=r.resistance,ce=K===void 0?1:K,de=r.backgroundColor,Q=r.className,pe=Q===void 0?"":Q,h=c.useRef(null),p=c.useRef(null),x=c.useRef(null),ue=c.useRef(null),I=!1,N=!1,y=!1,T=0,j=0;c.useEffect(function(){if(!(!o||!p||!p.current)){var t=p.current;return t.addEventListener("touchstart",z,{passive:!0}),t.addEventListener("mousedown",z),t.addEventListener("touchmove",F,{passive:!1}),t.addEventListener("mousemove",F),window.addEventListener("scroll",Z),t.addEventListener("touchend",P),t.addEventListener("mouseup",P),document.body.addEventListener("mouseleave",P),function(){t.removeEventListener("touchstart",z),t.removeEventListener("mousedown",z),t.removeEventListener("touchmove",F),t.removeEventListener("mousemove",F),window.removeEventListener("scroll",Z),t.removeEventListener("touchend",P),t.removeEventListener("mouseup",P),document.body.removeEventListener("mouseleave",P)}}},[E,o,a,C,X,i,$]),c.useEffect(function(){var t;if(!((t=h)===null||t===void 0)&&t.current){var g=h.current.classList.contains("ptr--fetch-more-treshold-breached");g||i&&V()<$&&m&&(h.current.classList.add("ptr--fetch-more-treshold-breached"),N=!0,m().then(w).catch(w))}},[i,E]);var V=function(){if(!p||!p.current)return-1;var t=window.scrollY,g=p.current.scrollHeight;return g-t-window.innerHeight},w=function(){requestAnimationFrame(function(){p.current&&(p.current.style.overflowX="hidden",p.current.style.overflowY="auto",p.current.style.transform="unset"),x.current&&(x.current.style.opacity="0"),h.current&&(h.current.classList.remove("ptr--pull-down-treshold-breached"),h.current.classList.remove("ptr--dragging"),h.current.classList.remove("ptr--fetch-more-treshold-breached")),I&&(I=!1),N&&(N=!1)})},z=function(t){y=!1,t instanceof MouseEvent&&(T=t.pageY),window.TouchEvent&&t instanceof TouchEvent&&(T=t.touches[0].pageY),j=T,!(t.type==="touchstart"&&ie(t.target,D.UP))&&(p.current.getBoundingClientRect().top<0||(y=!0))},F=function(t){if(y){if(window.TouchEvent&&t instanceof TouchEvent?j=t.touches[0].pageY:j=t.pageY,h.current.classList.add("ptr--dragging"),j<T){y=!1;return}t.cancelable&&t.preventDefault();var g=Math.min((j-T)/ce,X);g>=C&&(y=!0,I=!0,h.current.classList.remove("ptr--dragging"),h.current.classList.add("ptr--pull-down-treshold-breached")),!(g>=X)&&(x.current.style.opacity=(g/65).toString(),p.current.style.overflow="visible",p.current.style.transform="translate(0px, "+g+"px)",x.current.style.visibility="visible")}},Z=function(t){N||i&&V()<$&&m&&(N=!0,h.current.classList.add("ptr--fetch-more-treshold-breached"),m().then(w).catch(w))},P=function(){if(y=!1,T=0,j=0,!I){x.current&&(x.current.style.visibility="hidden"),w();return}p.current&&(p.current.style.overflow="visible",p.current.style.transform="translate(0px, "+C+"px)"),a().then(w).catch(w)};return u.createElement("div",{className:"ptr "+pe,style:{backgroundColor:de},ref:h},u.createElement("div",{className:"ptr__pull-down",ref:x},u.createElement("div",{className:"ptr__loader ptr__pull-down--loading"},l),u.createElement("div",{className:"ptr__pull-down--pull-more"},A)),u.createElement("div",{className:"ptr__children",ref:p},E,u.createElement("div",{className:"ptr__fetch-more",ref:ue},u.createElement("div",{className:"ptr__loader ptr__fetch-more--loading"},l))))};function le({onRefresh:r,children:n}){return e.jsx(Ve,{onRefresh:r,backgroundColor:"transparent",pullingContent:e.jsx("div",{className:"flex justify-center py-3 text-muted-foreground",children:e.jsx(Ue,{className:"size-5","aria-hidden":"true"})}),refreshingContent:e.jsx("div",{className:"flex justify-center py-3",children:e.jsx(De,{})}),children:e.jsx(e.Fragment,{children:n})})}le.__docgenInfo={description:"",methods:[],displayName:"PullToRefresh",props:{onRefresh:{required:!0,tsType:{name:"signature",type:"function",raw:"() => Promise<unknown>",signature:{arguments:[],return:{name:"Promise",elements:[{name:"unknown"}],raw:"Promise<unknown>"}}},description:""},children:{required:!0,tsType:{name:"ReactNode"},description:""}}};const Ze=500,er=36,rr=10,nr=r=>{const n=new AbortController;let o=!1;const s=new Set([-1]),i={capture:!0,signal:n.signal};document.addEventListener("click",a=>{a.pointerId!==r&&(!o||s.has(a.pointerId))||(a.preventDefault(),a.stopPropagation(),n.abort())},i),document.addEventListener("pointerup",a=>o||=a.pointerId===r,i),document.addEventListener("pointerdown",a=>o?n.abort():s.add(a.pointerId),i),document.addEventListener("pointercancel",a=>a.pointerId===r&&n.abort(),i)};function tr({onLongPress:r,disabled:n=!1}){const o=c.useRef(void 0),s=c.useRef({pointerId:-1,x:0,y:0}),i=c.useRef(0),a=c.useRef(!1);c.useEffect(()=>()=>clearTimeout(o.current),[]);const m=()=>{clearTimeout(o.current),o.current=void 0},d=({pointerId:l},f)=>{m(),i.current=f,o.current=setTimeout(()=>{o.current=void 0,nr(l),r()},Ze)};return{longPressProps:{onPointerDown:l=>{a.current=l.pointerType==="touch",!(n||l.button!==0||!l.isPrimary)&&(s.current={pointerId:l.pointerId,x:l.clientX,y:l.clientY},d(l,0))},onPointerMove:l=>{if(o.current===void 0||l.pointerId!==s.current.pointerId)return;if(!(l.buttons&1))return m();const f=Math.hypot(l.clientX-s.current.x,l.clientY-s.current.y);f>er?m():f>i.current+rr&&d(l,f)},onPointerUp:m,onPointerLeave:m,onPointerCancel:m,onContextMenu:l=>{!n&&a.current&&l.preventDefault()}}}}const{expect:or,within:sr}=__STORYBOOK_MODULE_TEST__,Tn={title:"Layout/Fabric shell"},ir=["Quarterly numbers","Lunch on Friday","Your receipt"],M={globals:{viewport:{value:"mobile"}}},ar=()=>{const[r,n]=c.useState(null);return e.jsx("div",{className:"h-dvh",children:e.jsx(se,{listTitle:"Inbox",name:"story-list",defaultListWidth:320,minListWidth:240,list:e.jsx("ul",{className:"grid gap-0.5 px-2",children:ir.map(o=>e.jsx("li",{children:e.jsx("button",{type:"button","aria-current":o===r?"true":void 0,onClick:()=>n(o),className:"w-full rounded-md px-3 py-2.5 text-left text-sm hover:bg-card/70 aria-[current=true]:bg-card aria-[current=true]:shadow-soft",children:o})},o))}),item:r&&e.jsxs("article",{className:"grid gap-3 p-4 desktop:p-8",children:[e.jsx(b,{variant:"ghost",size:"sm",className:"justify-self-start desktop:hidden",onClick:()=>n(null),children:"Inbox"}),e.jsx("h2",{className:"text-xl font-title",children:r})]}),empty:e.jsx(Se,{className:"h-full",children:e.jsx(Ee,{children:e.jsx(Ce,{children:"Select a message"})})})})})},_={render:()=>e.jsx(ar,{})},B={...M,..._},R={render:()=>e.jsxs("div",{className:"@container relative h-dvh p-4",children:[e.jsx("p",{children:"The page behind the panel."}),e.jsx(me,{title:"Sender",onClose:()=>{},children:e.jsx("p",{className:"text-sm",children:"In your contacts since March."})})]})},O={...M,...R},q={...M,render:()=>e.jsxs("div",{className:"relative h-dvh p-4",children:[e.jsx("p",{children:"The page behind the sheet."}),e.jsx(he,{title:"Filter",open:!0,onClose:()=>{},children:e.jsx("p",{className:"px-2 text-sm",children:"Unread only"})})]})},lr=()=>{const[r,n]=c.useState(0);return e.jsx("div",{className:"flex h-dvh flex-col",children:e.jsx(re,{title:"Add an account",steps:[{title:"Address",description:"The address you read mail on."},{title:"Review",description:"Check it, then add the account."}],activeStep:r,onStepChange:n,onExit:()=>{},finish:{label:"Add account",onFinish:()=>{}},children:e.jsxs("p",{className:"text-sm",children:["Step ",r+1]})})})},cr=Array.from({length:60},(r,n)=>`Row ${n+1} of a report nobody sized the box for`),dr=()=>e.jsx("div",{className:"flex h-dvh flex-col",children:e.jsx(re,{title:"Import settings",steps:[{title:"File",description:"Pick the file to import."},{title:"Review",description:"A step that runs well past the bottom of the screen."},{title:"Folders",description:"Folders the mail server still has to make.",blockedReason:"Finish step 2 first."}],activeStep:1,onStepChange:()=>{},actions:e.jsxs(e.Fragment,{children:[e.jsx(b,{variant:"secondary",children:"Choose another file"}),e.jsx(b,{children:"Import 60 changes"})]}),children:e.jsx("ul",{className:"divide-y divide-border",children:cr.map(r=>e.jsx("li",{className:"py-2 text-sm",children:r},r))})})}),S={globals:{viewport:{value:"laptopShort"}},render:()=>e.jsx(dr,{}),play:async({canvasElement:r})=>{const n=sr(r).getByRole("button",{name:"Import 60 changes"});await or(n.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)}},L={...S,globals:{viewport:{value:"mobileShort"}}},k={render:()=>e.jsx(lr,{})},H={...M,...k},pr=()=>{const[r,n]=c.useState("Swipe, hold or pull"),{longPressProps:o}=tr({onLongPress:()=>n("Held")}),[s,i]=c.useState(1),{moves:a,bind:m}=Be({item:String(s),onNext:()=>i(s+1),onPrevious:s>1?()=>i(s-1):void 0});return e.jsxs("div",{className:"h-dvh",children:[e.jsx(le,{onRefresh:async()=>n("Refreshed"),children:e.jsxs("div",{className:"grid gap-3 p-4 pb-28",children:[e.jsx("p",{role:"status",children:r}),e.jsx(Ae,{leading:{label:"Archive",icon:ne,onAct:()=>n("Archived")},trailing:{label:"Delete",icon:te,destructive:!0,onAct:()=>n("Deleted")},children:e.jsx("button",{type:"button",className:"w-full bg-card p-4 text-left",...o,children:"Swipe or hold this row"})}),e.jsx("div",{...m(),className:"overflow-hidden",children:e.jsxs("div",{ref:a,className:"rounded-md bg-card p-8",children:["Message ",s,". Swipe to the next one"]})})]})}),e.jsx(fe,{className:"desktop:hidden",tabs:[{label:"Mail",icon:He,current:!0},{label:"Calendar",icon:Ye}],action:{label:"Compose",icon:qe,onClick:()=>{}}})]})},Y={...M,render:()=>e.jsx(pr,{})},U={render:()=>e.jsx(Ie,{children:e.jsxs("div",{className:"flex gap-3 p-4",children:[e.jsxs(Te,{defaultOpen:!0,modal:!1,children:[e.jsx(je,{render:e.jsx(b,{variant:"secondary"}),children:"Actions"}),e.jsxs(Pe,{children:[e.jsxs(ee,{children:[e.jsx(ne,{})," Archive"]}),e.jsxs(ee,{variant:"destructive",children:[e.jsx(te,{})," Delete"]})]})]}),e.jsxs(Ne,{children:[e.jsx(Le,{render:e.jsx(b,{variant:"secondary"}),children:"Labels"}),e.jsx(_e,{children:e.jsx(Re,{children:e.jsx(ke,{children:"Labels"})})})]}),e.jsxs(ze,{children:[e.jsx(Fe,{render:e.jsx(b,{variant:"ghost",size:"icon","aria-label":"Inbox"}),children:e.jsx(Oe,{})}),e.jsx(We,{children:"Inbox"})]})]})})};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeColumnDemo />
}`,..._.parameters?.docs?.source}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...ThreeColumns
}`,...B.parameters?.docs?.source}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: () => <div className="@container relative h-dvh p-4">
            <p>The page behind the panel.</p>
            <RightPanel title="Sender" onClose={() => {}}>
                <p className="text-sm">In your contacts since March.</p>
            </RightPanel>
        </div>
}`,...R.parameters?.docs?.source}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...Panel
}`,...O.parameters?.docs?.source}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  ...phone,
  render: () => <div className="relative h-dvh p-4">
            <p>The page behind the sheet.</p>
            <Sheet title="Filter" open onClose={() => {}}>
                <p className="px-2 text-sm">Unread only</p>
            </Sheet>
        </div>
}`,...q.parameters?.docs?.source}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  globals: {
    viewport: {
      value: "laptopShort"
    }
  },
  render: () => <LongStepDemo />,
  play: async ({
    canvasElement
  }) => {
    const button = within(canvasElement).getByRole("button", {
      name: "Import 60 changes"
    });
    await expect(button.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
  }
}`,...S.parameters?.docs?.source},description:{story:"The rows scroll; the step's own buttons stay on a 1512×827 laptop (#1021).",...S.parameters?.docs?.description}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  ...WizardLongStep,
  globals: {
    viewport: {
      value: "mobileShort"
    }
  }
}`,...L.parameters?.docs?.source},description:{story:"The same step on a phone with the address bar and system nav showing.",...L.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <WizardDemo />
}`,...k.parameters?.docs?.source}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  ...phone,
  ...WizardFlow
}`,...H.parameters?.docs?.source}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  ...phone,
  render: () => <GesturesDemo />
}`,...Y.parameters?.docs?.source}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  render: () => <TooltipProvider>
            <div className="flex gap-3 p-4">
                <DropdownMenu defaultOpen modal={false}>
                    <DropdownMenuTrigger render={<Button variant="secondary" />}>
                        Actions
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem>
                            <Archive /> Archive
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive">
                            <Trash /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Popover>
                    <PopoverTrigger render={<Button variant="secondary" />}>
                        Labels
                    </PopoverTrigger>
                    <PopoverContent>
                        <PopoverHeader>
                            <PopoverTitle>Labels</PopoverTitle>
                        </PopoverHeader>
                    </PopoverContent>
                </Popover>
                <Tooltip>
                    <TooltipTrigger render={<Button variant="ghost" size="icon" aria-label="Inbox" />}>
                        <Inbox />
                    </TooltipTrigger>
                    <TooltipContent>Inbox</TooltipContent>
                </Tooltip>
            </div>
        </TooltipProvider>
}`,...U.parameters?.docs?.source}}};const jn=["ThreeColumns","ThreeColumnsPhone","Panel","PanelPhone","PhoneSheet","WizardLongStep","WizardLongStepPhone","WizardFlow","WizardFlowPhone","PhoneGestures","Menus"];export{U as Menus,R as Panel,O as PanelPhone,Y as PhoneGestures,q as PhoneSheet,_ as ThreeColumns,B as ThreeColumnsPhone,k as WizardFlow,H as WizardFlowPhone,S as WizardLongStep,L as WizardLongStepPhone,jn as __namedExportsOrder,Tn as default};
