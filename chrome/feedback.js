// Evaluate visible authentication signals only. Never send any page text to the worker.
function authenticationError(text,loginContext) {
  const t=(text||"").slice(0,600).normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .toLowerCase().replace(/\s+/g," ").trim();
  if (!t || /(?:codigo de verificacao|verification code|one.time code|autenticacao em dois fatores)/.test(t))return false;
  const account="(?:senha|usuario|login|log in|sign in|credencia(?:l|is)|matricula|\\bra\\b|autenticacao|autenticar|authentication|password|username|credentials|e-?mail)";
  const reject="(?:incorret|invalid|errad|falh|recusad|negad|incorrect|wrong|failed|nao confer|nao encontrad|nao correspond|nao reconhecid|nao cadastrad|nao autorizad|does not match|not recognized|unsuccessful|denied)";
  if (new RegExp(account+".{0,65}"+reject+"|(?:"+reject+"|erro ao|erro (?:de|na|no)).{0,55}"+account).test(t))return true;
  return loginContext && /acesso (negado|recusado)|access denied|nao foi possivel (?:entrar|acessar|autenticar|fazer (?:o )?login)|nao conseguimos (?:entrar|autenticar)|could not sign (?:you )?in|unable to (?:log|sign) in/.test(t);
}
function resultSignals() {
  const visible=e=>e.getClientRects().length && getComputedStyle(e).visibility==="visible" &&
    !e.closest("[hidden],[inert],[aria-hidden=true]");
  const hasPassword=Array.from(document.querySelectorAll('input[type="password" i]')).some(visible);
  const logout=!hasPassword && Array.from(document.querySelectorAll('a,button,[role="button"]')).some(e=>
    visible(e) && /^(sair|desconectar|encerrar sess[aã]o|log\s*out|sign\s*out)$/i.test((e.getAttribute("aria-label")||e.textContent||"").trim()));
  const selector='[role="alert"],[role="alertdialog"],[aria-live="assertive"],[aria-live="polite"],#login_error,.login-error,.alert-danger,.alert-warning,.alert-error,.error,.erro,.mensagem-erro,.invalid-feedback,.toast-error,.swal2-html-container,.swal2-title,[id*="error" i],[id*="erro" i],[class*="error" i],[class*="erro" i],form p,form [role="status"],dialog[open],.modal.show';
  const failed=Array.from(document.querySelectorAll(selector)).some(e=>
    !e.matches?.("input,textarea,select,option,script,style,[contenteditable]") &&
    visible(e) && authenticationError(e.innerText ?? e.textContent,hasPassword));
  return {logout,failed,hasPassword};
}
function outcome(before,now) {
  if(now.failed && !before.failed)return "oops";
  if(now.logout && !before.logout && !now.failed)return "joy";
  return null;
}

let watching=false, errorVisible=false;
function updateError(signals){

  if(!signals.failed){errorVisible=false;return;}
  if(!errorVisible && document.visibilityState==="visible"){
    errorVisible=true;
    chrome.runtime.sendMessage({action:"clearSuccess"}).catch(()=>{});
    showBearResult("oops");
  }
}
async function watchAttempt(at,before){
  if(watching || !at || Date.now()-at>=30000)return;
  watching=true;
  const tick=async()=>{
    if(Date.now()-at>=30000 || !chrome.runtime.id){watching=false;return;}
    const now=resultSignals();
    const mood=outcome(before,now);
    if(!mood || document.visibilityState!=="visible"){setTimeout(tick,500);return;}
    const ok=await chrome.runtime.sendMessage({action:"finishAttempt",at,mood}).catch(()=>false);
    if(ok){
      const latest=resultSignals();
      if(latest.failed)updateError(latest);
      else if(mood==="joy" && latest.logout){showBearResult("joy");}
    }
    watching=false;
  };
  setTimeout(tick,350);
}
function trackSubmission(before){

  chrome.runtime.sendMessage({action:"startAttempt"}).then(at=>watchAttempt(at,before)).catch(()=>{});
}
chrome.runtime.sendMessage({action:"resumeAttempt"}).then(at=>watchAttempt(at,{})).catch(()=>{});

// Report a visible rejection even when the site renders it after a manual retry.
function monitorLogin(){
  let queued=false;
  const scan=()=>{
    queued=false;
    if(!chrome.runtime.id){observer.disconnect();return;}
    if(document.visibilityState!=="visible")return;
    if(!watching&&!errorVisible&&!document.querySelector('input[type="password" i]'))return;
    const now=resultSignals();
    if(now.hasPassword || watching || errorVisible)updateError(now);
  };
  const schedule=()=>{if(!queued){queued=true;setTimeout(scan,200);}};
  const observer=new MutationObserver(schedule);
  observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["class","hidden","aria-hidden"]});
  document.addEventListener("visibilitychange",schedule);
  schedule();
}
if(typeof MutationObserver!=="undefined")monitorLogin();
chrome.runtime.onMessage?.addListener((msg,s,reply)=>{
  if(msg?.action!=="bearReplay" || s.id!==chrome.runtime.id || s.tab ||
     s.url!==chrome.runtime.getURL("popup.html") || msg.origin!==location.origin)return;
  const now=resultSignals();

  if(now.failed && (now.hasPassword||watching||errorVisible)){reply("oops");return;}
  if(!now.logout || now.failed){reply(null);return;}
  
  chrome.runtime.sendMessage({action:"previousSuccess"}).then(ok=>reply(ok?"joy":null),()=>reply(null));
  return true;
});


