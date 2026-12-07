import{j as S}from"./iframe-DcQUd8TX.js";import{I as b}from"./intelligence-panel-BFNhjwPq.js";import{S as k}from"./spam-verdict-panel-Bx24sO4j.js";import"./preload-helper-PPVm8Dsz.js";import"./category-presentation-4vprz89G.js";import"./bell-off-DoWmuMEO.js";import"./createLucideIcon-cebxmw7o.js";import"./sparkles-6BVoC7Xf.js";import"./star-DImUQykP.js";import"./x-BQ0EIaQU.js";import"./cn-IyxL_b2c.js";import"./avatar-B_WiomlC.js";import"./badge-CR_UsMk8.js";import"./button-BBLZgXZ0.js";import"./calendar-days-BvElqgM_.js";import"./reply-CJoL35ku.js";import"./calendar-event-chip-Bx-haMjZ.js";import"./calendar-color-CqvBY603.js";import"./globe-K37jBVn1.js";import"./mail-BrYjS5O1.js";import"./repeat-2uSzHqLw.js";import"./calendar-failure-note-euoNT4hr.js";import"./triangle-alert-D3TypQHQ.js";import"./calendar-invite-card-DhH5wBk6.js";import"./check-BqAyOwhW.js";import"./clock-Bp6dQE1-.js";import"./map-pin-CMyDo7I7.js";import"./trash-zoajb397.js";import"./attendee-row-DVHiSbt-.js";import"./minus-8khfSVPl.js";import"./calendar-clash-strip-CIzRtZv9.js";import"./calendar-parse-badge-kRpXwKoi.js";import"./file-text-COXiiiRf.js";import"./calendar-slot-offers-RJu-6KyQ.js";import"./calendar-suggestion-list-CTB5OByg.js";import"./event-suggestion-card-Dk3tRDI7.js";import"./plus-DotRTQVk.js";import"./blocked-reason-Dhiqqjai.js";import"./enums-GT5Spijy.js";import"./segmented-control-Chc7mj38.js";import"./spam-copy-BxlYFJxk.js";import"./spam-row-marker-0jbTig5y.js";import"./label-chip-B_sG6JGj.js";import"./label-color-CbbIIEbk.js";const h={state:"Set",cleanBelow:.4,spamAt:.85},R={labelId:"label-spam",name:"Spam",color:"Orange"},u=(n,l,f=[])=>({name:n,symbol:n,score:l,options:f}),x={state:"Checked",score:.72,action:"Warn",kind:"Spam",modelOutcome:"OutOfBand",decidedBy:"Rspamd",reasons:[u("LinkTextMismatch",.3,["bank.example -> login-check.example"]),u("FirstContactDomain",.25,["sender-domain.example"]),u("ProviderSpam",.17)]},e={sender:{name:"Alex Rivera",email:"alex@example.com",trust:"wellknown",firstSeenLabel:"Jan 2025"},category:{value:"personal"},spamAction:"reportSpam"},le={title:"Playground/Shipped/Mail/IntelligencePanel",component:b,parameters:{layout:"centered"}},r={args:{data:e}},o={args:{data:{...e,sender:{name:"Mailbox Admin",email:"missing_mailbox@missing_domain",trust:"unknown",firstSeenLabel:"today",addressUnverified:!0},category:{value:"uncategorized"}}}},t={args:{data:e,actions:{onReportSpam:()=>{}}}},a={args:{data:e,actions:{onReportSpam:()=>{}},spamCheck:S.jsx(k,{verdict:x,label:R,thresholds:h,placement:"MoveToSpam",linkComponent:({className:n,children:l})=>S.jsx("a",{href:"/settings/spam",className:n,children:l}),reportIssueHref:()=>"https://github.com/remit-mail/reader/issues/new",onNotSpam:()=>{}})}},s={args:{data:{...e,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}}}},m={args:{data:e,actions:{onReportSpam:()=>{}},reportSpamPending:!0}},g={name:"Weekly Deals",email:"news@deals.example",trust:"unknown",firstSeenLabel:"today"},p={args:{data:{...e,sender:g,category:{value:"newsletter"},placement:{action:"MoveToInbox",confidence:"Unsure",fromPlacement:"junk",reasons:["no-confident-signal","junk-not-rescued"],dryRun:!1}},actions:{onReportSpam:()=>{}}}},i={args:{data:{...e,sender:g,category:{value:"automated"},placement:{action:"MoveToJunk",confidence:"Confident",fromPlacement:"junk",reasons:["classifier=spam"],dryRun:!1},spamAction:"notSpam"},actions:{onNotSpam:()=>{}}}},c={args:{data:e,actions:{onReportSpam:()=>{}}}},d={args:{data:{...e,spamAction:"undoSpamReport"},actions:{onNotSpam:()=>{}},notSpamPending:!0}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    data: base
  }
}`,...r.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: {
        name: "Mailbox Admin",
        email: "missing_mailbox@missing_domain",
        trust: "unknown",
        firstSeenLabel: "today",
        addressUnverified: true
      },
      category: {
        value: "uncategorized"
      }
    }
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...t.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    spamCheck: <SpamVerdictPanel verdict={warnSpamVerdict} label={spamLabelFixture} thresholds={spamThresholdsFixture} placement="MoveToSpam" linkComponent={({
      className,
      children
    }) => <a href="/settings/spam" className={className}>
                        {children}
                    </a>} reportIssueHref={() => "https://github.com/remit-mail/reader/issues/new"} onNotSpam={() => {}} />
  }
}`,...a.parameters?.docs?.source},description:{story:"A warned message: the Spam check section sits under Sender.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...s.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    },
    reportSpamPending: true
  }
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: unknownSender,
      category: {
        value: "newsletter"
      },
      placement: {
        action: "MoveToInbox",
        confidence: "Unsure",
        fromPlacement: "junk",
        reasons: ["no-confident-signal", "junk-not-rescued"],
        dryRun: false
      }
    },
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...p.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      sender: unknownSender,
      category: {
        value: "automated"
      },
      placement: {
        action: "MoveToJunk",
        confidence: "Confident",
        fromPlacement: "junk",
        reasons: ["classifier=spam"],
        dryRun: false
      },
      spamAction: "notSpam"
    },
    actions: {
      onNotSpam: () => {}
    }
  }
}`,...i.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    data: base,
    actions: {
      onReportSpam: () => {}
    }
  }
}`,...c.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    data: {
      ...base,
      spamAction: "undoSpamReport"
    },
    actions: {
      onNotSpam: () => {}
    },
    notSpamPending: true
  }
}`,...d.parameters?.docs?.source}}};const ue=["Default","UnreadableSender","Reportable","WithSpamCheck","Reported","ReportSpamPending","MovedOutOfJunkUnsure","KeptInJunkByClassifier","LeftInInboxNoVerdict","NotSpamPending"];export{r as Default,i as KeptInJunkByClassifier,c as LeftInInboxNoVerdict,p as MovedOutOfJunkUnsure,d as NotSpamPending,m as ReportSpamPending,t as Reportable,s as Reported,o as UnreadableSender,a as WithSpamCheck,ue as __namedExportsOrder,le as default};
