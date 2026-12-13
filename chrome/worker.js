const host = "br.local.autologin";
const loginFiles=["bear.js","feedback.js","login.js"];
// Update only registrations that already belong to this extension.
chrome.runtime.onInstalled?.addListener(async()=>{
  const old=(await chrome.scripting.getRegisteredContentScripts()).filter(
    s=>s.id.startsWith("site-") && s.js?.length===1 && s.js[0]==="login.js");
  if(old.length)await chrome.scripting.updateContentScripts(old.map(s=>({id:s.id,js:loginFiles})));
});

function eligible(url) {
  return url.protocol === "https:" && !url.port && !url.username && !url.password &&
    /^[a-z0-9.-]+$/.test(url.hostname);
}

// Executes only in the main frame. Never inspect field values or page text.
function looksLikeAccount() {
  const visible = el => el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility === "visible" && !el.closest("[inert],[hidden],[aria-hidden=true]");
  return Array.from(document.querySelectorAll('input[type="password" i]')).some(p => {
    if (!visible(p) || !p.form) return false;
    const fields = Array.from(p.form.elements);
    return fields.some(e => e instanceof HTMLInputElement && visible(e) &&
      ["email","text","tel","number"].includes(e.type) &&
      (e.type === "email" || /user|login|mail|usuario|usuário|matricula|matrícula|cpf|telefone|phone|\bra\b/i
        .test([e.name,e.id,e.autocomplete,e.placeholder,e.getAttribute("aria-label")].join(" ")))) ||
      (p.autocomplete === "current-password" && fields.filter(e => e.type === "password").length === 1);
  });
}

async function currentSite(tabId, origin) {
  const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
  if (!tab || tab.id !== tabId || tab.status !== "complete" || tab.pendingUrl) return null;
  const u = new URL(tab.url);
  if (!eligible(u) || u.origin !== origin) return null;
  const match = origin + "/*";
  const [script] = await chrome.scripting.getRegisteredContentScripts({ids:["site-"+u.hostname]});
  if (!script?.matches.includes(match) || !await chrome.permissions.contains({origins:[match]})) return null;
  return u;
}

async function inspectSite(tabId, origin) {
  const u = await currentSite(tabId, origin);
  if (!u) return null;
  const [frame] = await chrome.scripting.executeScript({
    target:{tabId,frameIds:[0]}, func:looksLikeAccount
  });
  if (frame?.frameId !== 0 || !frame.documentId || frame.result !== true) return null;
  if ((await currentSite(tabId, origin))?.href !== u.href) return null;
  return {url:u, documentId:frame.documentId};
}

async function activateSite({tabId,origin,previousUrl}){
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  if (!tab || tab.id !== tabId || tab.pendingUrl || tab.url !== previousUrl) return {state:"changed"};
  const url = new URL(tab.url);
  if (!eligible(url) || origin !== url.origin) return {state:"changed"};
  const id = "site-"+url.hostname, matches = [origin+"/*"];
  if (!await chrome.permissions.contains({origins:matches})) return {state:"denied"};
  const scripts = await chrome.scripting.getRegisteredContentScripts({ids:[id]});
  if (!scripts.length) {
    await chrome.scripting.registerContentScripts([{id,matches,js:loginFiles,runAt:"document_idle"}]);
  }
  try {
    const current = await currentSite(tabId,origin);
    if (!current || current.href !== previousUrl) return {state:"manual"};
    await chrome.tabs.reload(tabId);
    return {state:"active"};
  } catch {return {state:"manual"};}
}

async function menuRequest({action, tabId, origin, documentId}) {
  const before = await inspectSite(tabId, origin);
  if (!before || (action === "open" && before.documentId !== documentId)) return {state:"idle"};
  const u = before.url;
  const central = u.hostname === "aluno.uninove.br" &&
    /^\/+seu\/+central\/+aluno(?:\/+index\.(?:php|html?))?\/*$/i.test(u.pathname);
  // Separate schema: an older host cannot interpret a status check as a login.
  const state = await chrome.runtime.sendNativeMessage(host,{op:"status",site:u.hostname,central});
  if (state === "existe") return {state};
  if (state !== "não existe") return {state:"erro"};
  const after = await inspectSite(tabId, origin);
  if (!after || before.documentId !== after.documentId || after.url.href !== u.href) return {state:"idle"};
  if (action === "open") {
    const ok = await chrome.runtime.sendNativeMessage(host,{op:"openManager"});
    return {state:ok === true ? "opened" : "erro"};
  }
  return {state, documentId:after.documentId, target:"AutoLogin:"+u.origin};
}

chrome.runtime.onMessage.addListener((msg,s,reply)=>{
  if (s.id !== chrome.runtime.id || s.tab || s.url !== chrome.runtime.getURL("popup.html") ||
      !msg || !["status","open","activate"].includes(msg.action)) return;
  const task = msg.action === "activate" ? activateSite(msg) : menuRequest(msg);
  task.then(reply,()=>reply({state:"erro"}));
  return true;
});

const busy=new Set();
const logoutWindow=45000;
const logoutDelay=800;
chrome.runtime.onMessage.addListener((msg,s,reply)=>{
 if(msg!=="userLogout" || s.id!==chrome.runtime.id || !s.tab || s.frameId!==0 || !s.url)return;
 const u=new URL(s.url);
 if(!eligible(u)||s.origin!==u.origin)return;
 const scope=s.tab.id+":"+u.origin;
 // Keep the normal cooldown. A confirmed click permits only one extra attempt.
 chrome.storage.session.set({
   ["exit:"+scope]:Date.now(),["bear:"+scope]:0,["joy:bear:"+scope]:0
 }).then(()=>reply(true),()=>reply(false));
 return true;
});
chrome.runtime.onMessage.addListener((msg,s,reply)=>{
 if(s.tab && s.frameId===0 && ["form","ready","filled","sent","format","fail"].includes(msg)){
  chrome.action.setTitle({tabId:s.tab.id,title:"AutoLogin - "+msg});return;
 }
 const retry=msg?.action==="loginAfterLogout";
 if((msg!=="login" && !retry) || !s.tab || s.frameId!==0 || s.id!==chrome.runtime.id) return;
 const u=new URL(s.url), key=s.tab.id+"-"+u.hostname;
 if(u.protocol!=="https:" || u.port || s.origin!==u.origin || busy.has(key)) return;
 busy.add(key);
 (async()=>{
  const ids=["site-"+u.hostname];
  if(!(await chrome.scripting.getRegisteredContentScripts({ids})).length) return null;
  const exitKey="exit:"+s.tab.id+":"+u.origin;
  const session=chrome.storage.session;
  const state=await session.get([key,exitKey]);
  const stamp=state[exitKey], age=Date.now()-stamp;
  const returning=!!stamp && age>=0 && age<logoutWindow;
  if(retry){
    if(!returning || msg.exitAt!==stamp || age<logoutDelay)return null;
    await session.remove(exitKey);
  }else{
    if(returning)return {delayMs:logoutDelay,exitAt:stamp};
    if(stamp)await session.remove(exitKey);
    if(Date.now()-(state[key]||0)<60000)return null;
  }
  const data=await chrome.runtime.sendNativeMessage(host,{domain:u.hostname,central:u.hostname==="aluno.uninove.br" && /^\/+seu\/+central\/+aluno(?:\/+index\.(?:php|html?))?\/*$/i.test(u.pathname)});
  if(!data.user || !data.pass){chrome.action.setTitle({tabId:s.tab.id,title:"AutoLogin - sem dados para login"});return null;}
  await chrome.storage.session.set({[key]:Date.now()});
  return data;
 })().then(reply,()=>{chrome.action.setTitle({tabId:s.tab.id,title:"AutoLogin - host"});reply(null)}).finally(()=>busy.delete(key));
 return true;
});






const claims=new Set();
chrome.runtime.onMessage.addListener((msg,s,reply)=>{
  if(!msg || !["startAttempt","resumeAttempt","finishAttempt","previousSuccess","clearSuccess"].includes(msg.action) ||
     !s.tab || s.frameId!==0 || s.id!==chrome.runtime.id || !s.url) return;
  const u=new URL(s.url);
  if(!eligible(u)||s.origin!==u.origin)return;
  const key="bear:"+s.tab.id+":"+u.origin;
  (async()=>{
    const session=chrome.storage.session;
    const loginKey=s.tab.id+"-"+u.hostname;
    const successKey="joy:"+key;
    if(msg.action==="clearSuccess"){await session.remove(successKey);return true;}
    const state=await session.get([key,loginKey,successKey]);
    if(msg.action==="previousSuccess")return !!state[successKey] && Date.now()-state[successKey]<1800000;
    const stamp=state[key];
    if(msg.action==="startAttempt"){
      if(!state[loginKey] || Date.now()-state[loginKey]>15000)return false;
      const now=Date.now();
      await session.set({[key]:now,[successKey]:0});
      return now;
    }
    if(!stamp || Date.now()-stamp>=30000)return false;
    if(msg.action==="resumeAttempt")return stamp;
    if(msg.at!==stamp || claims.has(key))return false;
    claims.add(key);
    try{
      await session.set({[successKey]:msg.mood==="joy"?Date.now():0});
      await session.remove(key);
      return true;
    }finally{claims.delete(key);}
  })().then(reply,()=>reply(false));
  return true;
});




