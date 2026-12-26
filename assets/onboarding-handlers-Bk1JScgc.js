import{h as n}from"./index-DuLGg0el.js";import{m as l}from"./fixtures-CDwwoCYX.js";import{H as o}from"./iframe-CupnK-LR.js";const i="/api",a="acc-new",u=t=>`<?xml version="1.0"?>
<clientConfig version="1.1">
  <emailProvider id="${t}">
    <incomingServer type="imap">
      <hostname>mail.${t}</hostname>
      <port>993</port>
      <socketType>SSL</socketType>
    </incomingServer>
    <outgoingServer type="smtp">
      <hostname>mail.${t}</hostname>
      <port>465</port>
      <socketType>SSL</socketType>
    </outgoingServer>
  </emailProvider>
</clientConfig>`,g=()=>new Promise(()=>{}),d=t=>[n.get("https://autoconfig.thunderbird.net/v1.1/:domain",({params:s})=>t==="slow"?g():t==="missing"?new o(null,{status:404}):o.text(u(String(s.domain)),{headers:{"Content-Type":"application/xml"}})),n.get(/^https:\/\/autoconfig\.[^/]+\/mail\/config-v1\.1\.xml$/,()=>new o(null,{status:404}))],S=({autoconfig:t="found",connection:s={imapSuccess:!0,smtpSuccess:!0},createFails:r=!1,sync:c={syncPhase:"complete",mailboxCountTotal:6,mailboxCountSynced:6,mailboxes:[]}}={})=>[...d(t),n.post(`${i}/accounts/test-connection`,()=>o.json(s)),n.post(`${i}/accounts`,async({request:m})=>{if(r)return o.error();const e=await m.json(),p=typeof e=="object"&&e!==null&&"email"in e&&typeof e.email=="string"?e.email:"alice@northwind.example";return o.json(l({accountId:a,email:p}))}),n.get(`${i}/accounts/${a}/sync/status`,()=>o.json({accountId:a,...c}))];export{a as N,S as o};
