import{j as r,r as v}from"./iframe-CupnK-LR.js";import{M as d}from"./mobile-reading-pane-BWSxOMUf.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";import"./notice-place-CvJ6_FIs.js";import"./layout-breakpoints-BWoFgwen.js";import"./use-match-media-jCA04E1P.js";import"./arrow-left-BRng3C57.js";import"./createLucideIcon-DFQQEYhr.js";import"./button-DpGhY1ZP.js";import"./index-BFE4cMjq.js";import"./useButton-DZEnqrMk.js";import"./useRenderElement-B_Ug7toX.js";import"./formatErrorMessage-ChoxhDD1.js";import"./use-swipe-navigation-D3r5otQR.js";const{expect:i,waitFor:p,within:g}=__STORYBOOK_MODULE_TEST__,m=["First message","Second message","Third message"],_={title:"Design System/Primitives/MobileReadingPane",component:d,parameters:{layout:"fullscreen"}},w=()=>{const[t,e]=v.useState(1),a=n=>{const o=m[n];return o===void 0?void 0:{from:"Ada Fennimore",subject:o,snippet:"The numbers are ready.",onOpen:()=>e(n)}};return r.jsx("div",{className:"h-96 max-w-md",children:r.jsx(d,{subject:m[t]??"",onBack:()=>{},id:String(t),next:a(t+1),previous:a(t-1),children:r.jsx("p",{className:"p-4",children:"Swipe the body left or right."})})})},c=(t,e)=>{const a=g(document.body).getByText("Swipe the body left or right."),n=(o,l)=>a.dispatchEvent(new PointerEvent(o,{bubbles:!0,buttons:o==="pointerup"?0:1,pointerType:"touch",pointerId:1,clientX:l,clientY:200}));n("pointerdown",t),n("pointermove",(t+e)/2),n("pointermove",e),n("pointerup",e)},s={name:"Swipe to open next and previous (interactive)",render:()=>r.jsx(w,{}),play:async({canvasElement:t})=>{const e=g(t);await i(e.getByRole("heading")).toHaveTextContent("Second message"),c(300,100),await p(()=>i(e.getByRole("heading")).toHaveTextContent("Third message")),c(100,300),await p(()=>i(e.getByRole("heading")).toHaveTextContent("Second message")),c(100,300),await p(()=>i(e.getByRole("heading")).toHaveTextContent("First message"))}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "Swipe to open next and previous (interactive)",
  render: () => <SwipeBetweenMessages />,
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading")).toHaveTextContent("Second message");
    swipe(300, 100);
    await waitFor(() => expect(canvas.getByRole("heading")).toHaveTextContent("Third message"));
    swipe(100, 300);
    await waitFor(() => expect(canvas.getByRole("heading")).toHaveTextContent("Second message"));
    swipe(100, 300);
    await waitFor(() => expect(canvas.getByRole("heading")).toHaveTextContent("First message"));
  }
}`,...s.parameters?.docs?.source}}};const f=["SwipeToOpenNextAndPrevious"];export{s as SwipeToOpenNextAndPrevious,f as __namedExportsOrder,_ as default};
