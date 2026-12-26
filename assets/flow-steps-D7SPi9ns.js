const a=(o,r,e=!1)=>o.map((s,n)=>n>r?{...s,blockedReason:`Finish step ${r+1} first.`}:n<r&&e?{...s,blockedReason:"Already done."}:s);export{a as s};
