import{j as e}from"./iframe-CupnK-LR.js";import{S as m,a as n}from"./spam-daily-chart-bo7MbxA8.js";import"./preload-helper-PPVm8Dsz.js";import"./cn-9uPUWyqs.js";const d=1440*60*1e3,i=Date.UTC(2026,10,13),p=t=>new Date(i-t*d).toISOString().slice(0,10),c=[3,5,2,6,4,1,0,4,7,3,5,2,3,6,4],l=Array.from({length:30},(t,s)=>{const o=c[s%c.length]??0;return{date:p(29-s),moved:o,warned:Math.ceil(o/2)}}),S={title:"Mail/Spam & rescue",component:m,parameters:{layout:"centered"},decorators:[t=>e.jsx("div",{className:"w-80",children:e.jsx(t,{})})],args:{title:"Spam",tone:"warning",days:l}},r={},a={render:()=>e.jsxs("ul",{className:"space-y-1 text-xs text-muted-foreground",children:[e.jsxs("li",{className:"flex items-center gap-1.5",children:[e.jsx(n,{verdict:"moved"}),"Moved"]}),e.jsxs("li",{className:"flex items-center gap-1.5",children:[e.jsx(n,{verdict:"warned"}),"Warned"]})]})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source},description:{story:"Thirty days of spam, moved under warned.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <ul className="space-y-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5">
                <SpamChartKey verdict="moved" />
                Moved
            </li>
            <li className="flex items-center gap-1.5">
                <SpamChartKey verdict="warned" />
                Warned
            </li>
        </ul>
}`,...a.parameters?.docs?.source},description:{story:"One key for both charts: each verdict in the colour of either chart.",...a.parameters?.docs?.description}}};const f=["Spam","Key"];export{a as Key,r as Spam,f as __namedExportsOrder,S as default};
