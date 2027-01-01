// This is a self-contained recovery page. It needs no game scripts, CDN or saved release.
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export function maintenanceResponse(){
 return Response.json({error:'ISLA is temporarily offline for maintenance.',maintenance:true},{status:503,headers:{...headers,'Retry-After':'60'}});
}
export function maintenancePage(request){
 return new Response(request.method==='HEAD'?null:page,{status:503,headers:{...headers,
  'Content-Type':'text/html; charset=utf-8','Retry-After':'60','X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
 }});
}
const page=String.raw`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#102d32"><title>ISLA · Maintenance</title>
<style>
:root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;color:#f2f7ed;background:#102d32}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;position:relative;isolation:isolate;background:linear-gradient(#0b252e,#194852 46%,#698d88 67%,#12292e 68%);display:grid;grid-template-rows:auto 1fr auto}
.brand{padding:max(20px,env(safe-area-inset-top)) 0 0 max(26px,env(safe-area-inset-left));font:bold 23px Arial;letter-spacing:.24em}
.scene{position:absolute;inset:auto 0 0;width:100%;height:46%;z-index:-1;pointer-events:none}
main{align-self:start;text-align:center;margin:clamp(16px,10vh,128px) auto 34vh;padding:0 18px}
.flag{font-weight:700;letter-spacing:.2em;color:#ffe1a6;font-size:11px;display:flex;align-items:center;justify-content:center;gap:9px}
.flag:before{content:'';height:8px;width:8px;border-radius:50%;background:#ffd285;box-shadow:0 0 12px #ffc65d80}
h1{font-size:clamp(39px,6vw,78px);letter-spacing:-.055em;line-height:1.07;margin:16px 0}
p{margin:0 auto 25px;color:#d5e9e3}
button,input{font:inherit;color:inherit;border-radius:8px;min-height:45px}
button{font-weight:650;cursor:pointer;padding:10px 20px;border:0;background:#c2f5cd;color:#132d32}
button:disabled{opacity:.65}button:hover{filter:brightness(1.08)}
button:focus-visible,input:focus-visible{outline:3px solid #ffd99a;outline-offset:3px}
footer{display:flex;justify-content:flex-end;padding:4px max(14px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) 8px}
#login{display:inline-flex;align-items:center;gap:6px;font-size:11px;line-height:1;color:#dfefeb;background:transparent;padding:0 9px}
dialog{width:min(370px,calc(100vw - 30px));border:1px solid #87b1ac70;border-radius:16px;padding:24px;background:#112e34;color:#eef8ef;box-shadow:0 24px 70px #06141960}
dialog::backdrop{background:#06181ecd;backdrop-filter:blur(5px)}
h2{margin:0 0 10px;letter-spacing:-.04em;font-size:25px}
dialog p{font-size:14px;margin:0 0 12px}
label{display:block;margin:14px 0;font-size:14px;font-weight:600}
input{display:block;width:100%;border:1px solid #547476;background:#0b242b;font-size:16px;margin-top:5px;padding:8px 11px}
#pin{letter-spacing:.2em}
#problem{color:#ffc6a8;overflow-wrap:anywhere}
dialog button{width:100%}
#cancel{background:transparent;color:#dbede9;margin-top:5px}
#result{display:block;font-size:14px;margin:12px auto 0;max-width:28em}
@media(max-height:580px){.brand{font-size:17px;padding-top:12px}main{margin:0 auto 29vh}h1{font-size:35px;margin:6px 0}p{font-size:14px;margin-bottom:12px}.scene{height:38%}}
</style></head>
<body><header class="brand">ISLA</header>
<main>
 <div class="flag">MAINTENANCE</div>
 <h1>ISLA is offline.</h1>
 <p>The roads are temporarily closed. Check back soon.</p>
 <button id="check">Check again&nbsp; ↻</button>
 <span role="status" id="result"></span>
</main>
<svg class="scene" viewBox="0 0 1400 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <defs>
  <linearGradient id="water" x2="0" y2="1"><stop stop-color="#508682"/><stop offset="1" stop-color="#154951"/></linearGradient>
  <linearGradient id="road" x2="0" y2="1"><stop stop-color="#395158"/><stop offset="1" stop-color="#101f2b"/></linearGradient>
  <pattern id="stripe" width="36" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect width="36" height="24" fill="#ffe9b6"/><rect width="18" height="24" fill="#e1834a"/></pattern>
 </defs>
 <path d="M0 109 100 80 264 125 395 96 563 164 688 143 820 172 1025 102 1120 133 1302 78 1400 107V260H0" fill="#305b60"/>
 <path d="m0 145 140 -35 143 66 147 -19 147 34 208 18 170 -35 120 -4 223 -61 102 24v160H0" fill="#19484c"/>
 <path d="M0 194H1400V436H0" fill="url(#water)"/>
 <path d="M0 209h529m-322 15h204m-393 21h310m578-26h231m31-14h240m-334 47h193M401 207h66" stroke="#8cb3a6" opacity=".53" stroke-width="3"/>
 <path d="M0 270q196-44 414-6l286-61 312 59q154-26 388 3v165H0" fill="#133e40"/>
 <path d="m0 308 116-19 109 5 163-6 284-82h55l280 85 222-8 171 26v121H0" fill="#0c2a31"/>
 <path d="M659 203h82l422 227H237Z" fill="url(#road)"/>
 <path d="M653 216 304 430h-15zm94 0 349 214h15z" fill="#aac5b9" opacity=".66"/>
 <path d="m697 327 6 0 2 16h-10zm-5 49h16l6 54h-28z" fill="#e1be76"/>
 <g fill="#14232b"><path d="M609 240h13v74h-13zm169 0h13v74h-13z"/><rect x="595" y="306" width="41" height="10" rx="4"/><rect x="764" y="306" width="41" height="10" rx="4"/></g>
 <rect x="590" y="231" width="220" height="30" rx="4" fill="url(#stripe)" stroke="#132a34" stroke-width="4"/>
 <g fill="#ffc879" stroke="#273c3e" stroke-width="4"><circle cx="616" cy="219" r="9"/><circle cx="784" cy="219" r="9"/></g>
</svg>
<footer><button id="login" aria-haspopup="dialog"><svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="8" width="12" height="9" rx="2"/><path d="M5.5 8V5a3.5 3.5 0 0 1 7 0v3M9 11v3"/></svg>Owner login</button></footer>
<dialog id="owner" aria-labelledby="title">
 <h2 id="title">Owner login</h2>
 <form id="credentials" method="post" hidden>
  <label>Username<input id="name" name="username" autocomplete="username" autocapitalize="none" maxlength="254" required></label>
  <label>Password<input id="password" name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
  <button>Sign in</button>
 </form>
 <form id="restore" method="post" hidden>
  <p>Enter your owner PIN to reopen ISLA for everyone.</p>
  <label>Owner PIN<input type="password" id="pin" autocomplete="off" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required></label>
  <button>Enable game</button>
 </form>
 <p id="problem" role="alert"></p>
 <button type="button" id="cancel">Cancel</button>
</dialog>
<script>
'use strict';
const $=id=>document.getElementById(id),dialog=$('owner'),signIn=$('credentials'),restore=$('restore');
async function call(path,body){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),20000);
 try{
  const response=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',redirect:'error',signal:ac.signal,
   ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw Error(data?.error||'Could not reach ISLA. Try again.');
  return data;
 }finally{clearTimeout(timer)}
}
const enter=()=>location.replace('/?menu=1');
$('check').onclick=async()=>{
 $('check').disabled=true;
 try{const s=await call('maintenance');if(s.maintenance===false)return enter();$('result').textContent='Still offline. Try again a little later.'}
 catch{$('result').textContent='Could not check ISLA. Please try again.'}
 finally{$('check').disabled=false}
};
function view(signedIn){
 $('title').textContent=signedIn?'Reopen ISLA?':'Owner login';
 signIn.hidden=signedIn;restore.hidden=!signedIn;
 $(signedIn?'pin':'name').focus();
}
let busy=false;
async function run(fn){
 if(busy)return;
 busy=true;$('problem').textContent='';
 for(const b of dialog.querySelectorAll('button'))b.disabled=true;
 try{await fn()}catch(e){$('problem').textContent=e.name==='AbortError'?'Request timed out. Check again.':e.message}
 finally{busy=false;for(const b of dialog.querySelectorAll('button'))b.disabled=false}
}
$('login').onclick=()=>run(async()=>{
 dialog.showModal();
 const s=await call('owner/maintenance');if(!s.maintenance)return enter();view(s.owner);
});
signIn.onsubmit=e=>{
 e.preventDefault();run(async()=>{
  const password=$('password').value;$('password').value='';
  await call('owner/login',{username:$('name').value.trim(),password});
  signIn.reset();view(true);
 });
};
restore.onsubmit=e=>{
 e.preventDefault();run(async()=>{
  const pin=$('pin').value;restore.reset();
  try{
   const s=await call('owner/maintenance',{maintenance:false,pin});
   if(s.ok&&s.maintenance===false)enter();
  }catch(err){
   if(err.message==='Sign in as the owner in regular ISLA.')view(false);
   throw err;
  }
 });
};
dialog.oncancel=e=>{if(busy)e.preventDefault()};
$('cancel').onclick=()=>dialog.close();
dialog.onclose=()=>{signIn.reset();restore.reset();signIn.hidden=restore.hidden=true;$('problem').textContent=''};
</script></body></html>`;
