(()=>{
 const report=state=>chrome.runtime.sendMessage(state).catch(()=>{});
 const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/([a-z])([A-Z])/g,"$1 $2").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const describe=e=>norm([e.id,e.name,e.placeholder,e.title,e.autocomplete,e.getAttribute("aria-label"),
  ...Array.from(e.labels||[],l=>l.textContent),e.tagName==="BUTTON"?e.textContent:e.type==="submit"||e.type==="button"?e.value:""].join(" "));
 const visible=e=>e.getClientRects().length && !e.matches(":disabled") && !e.readOnly && getComputedStyle(e).visibility==="visible" && !e.closest("[inert],[aria-hidden=true]");
 const login=/\b(entrar|acessar|acesso|login|logar|sign in|signin|log in|iniciar sessao|autenticar|btn conf)\b/;
 const other=/\b(cadastro|cadastrar|registrar|register|sign up|signup|criar|create|nova|novo|new|reset|redefinir|alterar|trocar|change|recuperar|forgot|confirmar senha|confirm password|repetir|repeat|excluir|delete|cancelar|cancel|sair|logout)\b/;
 function find(){
  if(document.querySelector("base[target]"))return;
  const found=[];
  for(const f of document.forms){
   if(typeof f.action!=="string" || f.method!=="post" || !["","_self"].includes(f.target))continue;
   const dest=new URL(f.action);
   if(dest.origin!==location.origin || dest.username || dest.password)continue;
   const meta=norm([f.id,f.name,location.pathname,dest.pathname].join(" "));
   const all=Array.from(f.elements);
   const pw=all.filter(e=>e.type==="password");
   if(pw.length!==1 || !visible(pw[0]) || other.test(meta+" "+describe(pw[0])))continue;
   const users=all.filter(e=>e instanceof HTMLInputElement && ["text","email","tel","number"].includes(e.type)&&visible(e));
   if(users.length!==1)continue;
   const user=users[0], pass=pw[0], hint=describe(user);
   if(other.test(hint)||/\b(otp|one time code|token|captcha|codigo)\b/.test(hint))continue;
   const identified=user.type==="email" || /\b(user|username|usuario|email|e mail|login|matricula|ra|cpf|documento|telefone|phone|celular|account|identificador|identificacao|student id)\b/.test(hint);
   const buttons=all.filter(e=>["submit","button"].includes(e.type)&&visible(e));
   const matches=buttons.filter(e=>login.test(describe(e))&&!other.test(describe(e)));
   const strong=/\bcurrent password\b/.test(describe(pass));
   if(!identified&&!strong || matches.length>1)continue;
   let btn=matches[0];
   if(!btn){
    if(!strong && !(identified && login.test(meta)))continue;
    if(buttons.length){
     if(buttons.length!==1||buttons[0].type!=="submit"||other.test(describe(buttons[0])))continue;
     btn=buttons[0];
    }
   }
   if(btn && ["formaction","formtarget","formmethod","formnovalidate"].some(a=>btn.hasAttribute(a)))continue;
   if(location.hostname==="aluno.uninove.br" && (/\bcpf\b/.test(norm(user.placeholder)) || !btn))continue;
   found.push([f,user,pass,btn,f.action,location.href]);
  }
  if(found.length===1)return found[0];
 }
 function write(el,value){
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);
  for(const event of ["input","change"])el.dispatchEvent(new Event(event,{bubbles:true}));
 }
 report("ready");
 let generation=0, timer;
 function restart(afterExit=false){
  clearInterval(timer);
  const run=++generation;
  let count=0;
  timer=setInterval(async()=>{
   if(++count>=(afterExit?90:40))clearInterval(timer);
  try{
   if(document.visibilityState!=="visible")return;
   const a=find();
   if(!a)return;
   clearInterval(timer);
   const [form,user,pw,btn]=a;
   if(user.value||pw.value)return;
   const unchanged=()=>{const b=find();return run===generation && document.visibilityState==="visible" && b && a.every((v,i)=>v===b[i]);};
   report("form");
   let data=await chrome.runtime.sendMessage("login");
   if(data?.delayMs===800 && data.exitAt){
     const exitAt=data.exitAt;
     await new Promise(resolve=>setTimeout(resolve,data.delayMs));
     if(!unchanged() || user.value || pw.value ||
        (typeof resultSignals==="function" && resultSignals().failed))return;
     data=await chrome.runtime.sendMessage({action:"loginAfterLogout",exitAt});
   }
   if(!data||!unchanged()||user.value||pw.value)return;
   if(location.hostname==="aluno.uninove.br"&&!/^\d+$/.test(data.user)){report("format");return;}
   write(user,data.user);
   if(!unchanged()||user.value!==data.user||pw.value)return;
   write(pw,data.pass);
   if(!unchanged()||user.value!==data.user||pw.value!==data.pass||!form.checkValidity())return;
   const before=typeof resultSignals==="function"?resultSignals():null;
   if(btn)btn.click();else HTMLFormElement.prototype.requestSubmit.call(form);
   if(before)trackSubmission(before);
   report("sent");
  }catch{report("fail");}
  },500);
 }
 function logoutClick(event){
   if(!event.isTrusted || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
   const link=event.target.closest?.('a,button,[role="button"],[role="menuitem"],input[type="submit"],input[type="button"],[onclick]');
   if(!link || link.matches(":disabled") || (link.target && link.target!=="_self"))return;
   const labels=[link.getAttribute("aria-label"),link.title,link.innerText,link.id,link.querySelector("img")?.alt];
   if(link instanceof HTMLInputElement)labels.push(link.getAttribute("value"));
   const exit=/^(?:btn )?(?:sair|sair da conta|sair do sistema|desconectar|encerrar sessao|finalizar sessao|log ?out|sign ?out)$/;
   let route=false;
   if(link.tagName==="A"){
     try{
       const dest=new URL(link.href,location.href);
       route=dest.origin===location.origin && /(^|\/)(logout|logoff|sair|signout)(?:\.[a-z0-9]+)?\/?$/i.test(dest.pathname);
     }catch{}
   }
   if(!route&&!labels.some(label=>label&&exit.test(norm(label))))return;
   chrome.runtime.sendMessage("userLogout").catch(()=>{});
   restart(true);
 }
 document.addEventListener("click",logoutClick,true);
 window.addEventListener("pageshow",event=>{if(event.persisted)restart(true);});
 restart();
})();

