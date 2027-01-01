import{o as s,P as a,M as e}from"./mail-handlers-eFtAEISf.js";const i=s({id:"planning",accountId:a,to:"ada@example.com",subject:"Re: Q3 planning",body:"Thursday works for me. I'll bring the numbers.",status:"queued",ago:40*e}),r=s({id:"review",accountId:a,to:"jonas@example.org",subject:"Design review notes",body:`Hi Jonas,

Here are the notes from this morning. The header stays as it is, and we look at the search again next week.

Alice`,status:"failed",ago:58*e,lastError:"Remit couldn't connect to the mail server. Send this message again later."}),d={...s({id:"lease",accountId:a,to:"amara@example.org",subject:"Signed lease",body:`Hi Amara,

The lease is signed. The first of the month works for us.

Alice`,status:"unfiled",ago:70*e,lastError:"Sending stopped before the result was stored, so this message may already have been delivered. Check with the recipient before sending it again."}),ccAddresses:["mira@example.org"],mayHaveArrived:!0},c={...s({id:"minutes",accountId:a,to:"ken@example.org",subject:"Minutes",body:`Hi Ken,

The minutes of Tuesday, as promised.

Alice`,status:"unfiled",ago:89*e,sentAgo:89*e,lastError:"This message was sent, but remit found no Sent folder in this account for the copy. Choose one in Settings for your next messages."}),mayHaveArrived:!0},l=[i,r,d,c],m=["jonas","ada","amara","ken","mira","tomas","yara"],h=(t,o)=>m.slice(0,o).map(n=>({...t,outboxMessageId:`out-invitation-${n}`,toAddresses:[`${n}@example.org`],ccAddresses:[],subject:"Invitation: Team lunch",textBody:`Team lunch
Wednesday 10 June 2026, 12:30
The canteen`}));export{c as a,h as i,d as m,r as n,l as o,i as s};
