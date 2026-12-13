const el = id => document.getElementById(id);
const toggle = el("toggle"), shortcut = el("open"), notice = el("notice");
function mascot(mood,button=toggle){
  if (typeof drawBear!=="function")return;
  const bear=el("mascot");
  button.before(bear);
  drawBear(bear,mood);
}
mascot("idle");
function fail(){
  mascot("idle");
  el("registration").hidden = true;
  notice.textContent = "Não foi possível verificar o cadastro ou abrir o Gerenciador. Confira o componente local.";
}
function showState(active){
  notice.className="";
  mascot(active?"idle":"point");
  el("status").textContent = active ? "Ativo" : "Inativo";
  toggle.className = active ? "active" : "";
  toggle.textContent = active ? "Desativar neste site" : "Ativar neste site";
  toggle.hidden = false;
  toggle.disabled = false;
  notice.textContent = active ? "O login automático está ativo neste site." :
    "Ao ativar, a página será recarregada automaticamente.";
}
async function init(){
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  const url = tab?.url && new URL(tab.url);
  if (!url || url.protocol !== "https:" || url.port || url.username || url.password || !/^[a-z0-9.-]+$/.test(url.hostname)){
    el("site").textContent = "Abra um site seguro";
    notice.textContent = "Disponível apenas em sites HTTPS na porta padrão.";
    return;
  }
  const origin = url.origin, id = "site-"+url.hostname, origins = [origin+"/*"];
  el("site").textContent = url.hostname;
  const registered = (await chrome.scripting.getRegisteredContentScripts({ids:[id]})).length > 0;
  let enabled = registered && await chrome.permissions.contains({origins});
  showState(enabled);
  let revision = 0;
  const send = (action,documentId) => chrome.runtime.sendMessage({action,tabId:tab.id,origin,documentId});
  toggle.onclick = async () => {
    if(toggle.disabled)return;
    revision++;
    toggle.disabled = true;
    el("registration").hidden = true;
    try {
      if (enabled) {
        await chrome.scripting.unregisterContentScripts({ids:[id]});
        enabled=false;
        await chrome.permissions.remove({origins});
        showState(false);
        notice.textContent="Login automático desativado. Recarregue as outras abas deste site para aplicar a mudança.";
      } else {
        if (!await chrome.permissions.request({origins})) {
          notice.textContent="Acesso não concedido. A página continua como está.";
          return;
        }
        const res=await chrome.runtime.sendMessage({action:"activate",tabId:tab.id,origin,previousUrl:tab.url});
        if (res?.state==="changed" || res?.state==="denied") {
          notice.textContent="Ativação interrompida. Abra o menu novamente.";
          return;
        }
        if (!["active","manual"].includes(res?.state)) throw Error();
        enabled=true;
        showState(true);
        notice.textContent = res.state==="active" ? "Ativado! A página está recarregando." :
          "Ativado. Recarregue a página quando estiver pronto.";
      }
      await chrome.action.setBadgeText({tabId:tab.id,text:enabled?"ON":"OFF"}).catch(()=>{});
    } catch {notice.textContent = "Não foi possível concluir. Abra o menu novamente.";}
    finally {toggle.disabled=false;}
  };
  if (!enabled) return;
  // Opening the menu replays the animation without submitting the form again.
  const replay = chrome.tabs.sendMessage ? await chrome.tabs.sendMessage(tab.id,
    {action:"bearReplay",origin},{frameId:0}).catch(()=>null) : null;
  if (revision) return;
  if (replay==="joy" || replay==="oops") {
    mascot(replay);
    notice.textContent = replay==="joy" ? "Login realizado!" : "OPS! Algo de errado aconteceu.";
    notice.className="bubble";
    return;
  }
  const result = await send("status");
  if (revision) return;
  if (result?.state === "erro" || !result) return fail();
  if (result.state !== "não existe" || !result.documentId || result.target !== "AutoLogin:"+origin) return;
  notice.textContent = "Falta cadastrar a credencial deste site.";
  el("target").textContent = result.target;
  el("registration").hidden = false;
  mascot("point",shortcut);
  shortcut.onclick = async event => {
    if (!event.isTrusted || shortcut.disabled || !enabled) return;
    shortcut.disabled = true;
    mascot("cover",shortcut);
    try {
      const r = await send("open",result.documentId);
      if (revision) return;
      if (!r || r.state === "erro") return fail();
      if (r.state === "opened") notice.textContent = "Conclua o cadastro manualmente no Windows.";
      else {mascot("idle");el("registration").hidden=true;notice.textContent="Feche e abra o menu para atualizar.";}
    } catch {fail();}
  };
}
init().catch(fail);


