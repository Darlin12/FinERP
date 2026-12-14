import {validateFields,makeModules} from './model.js';
const root=document.querySelector('#app');
const brand='<div class="brand"><span class="logo" aria-hidden="true">F</span> FinERP</div>';
let panel=null, section='Resumen';
const pages=['Resumen','Movimientos','Presupuestos','Reportes'];
async function requestPost(path,body) {
  const t=await fetch('/api/acceso/token',{cache:'no-store'});
  if(!t.ok) throw new Error('token');
  const {token}=await t.json();
  return fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-TOKEN':token},body:JSON.stringify(body)});
}
async function loadPanel(){
  const r=await fetch('/api/panel',{cache:'no-store'});
  if(!r.ok) return false;
  panel=await r.json(); return true;
}
function table(head,rows) {
  return '<div class="table-wrap"><table><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function focusHeading(){const h=document.querySelector('main h1,main h2');h.tabIndex=-1;h.focus();}
function login() {
  root.innerHTML='<div class="login"><aside class="cover">'+brand+'<div><span class="eyebrow">Control financiero</span><h1>Las cuentas, en orden.</h1><p class="sub">Movimientos, presupuestos y reportes en un solo lugar para el equipo financiero.</p></div><p class="stripe">FinERP · Prototipo académico</p></aside><main class="login-main"><section class="login-card" aria-labelledby="title"><span class="eyebrow muted">Acceso al sistema</span><h2 id="title">Iniciar sesión</h2><p class="muted">Ingresa para ver el resumen de finanzas.</p><form novalidate><label for="email">Correo de acceso</label><input id="email" type="email" required autocomplete="username" placeholder="nombre@empresa.com"><label for="password">Contraseña</label><input id="password" required type="password" autocomplete="current-password" placeholder="Tu contraseña"><div id="err" class="error" role="alert" hidden></div><button class="btn" type="submit">Entrar al panel</button></form><p class="helper"><strong>Cuenta de demostración</strong><br>Correo: demo@finerp.example<br>Contraseña: FinERP-Demo24</p></section></main></div>';
  root.querySelector('form').addEventListener('submit',async event=>{
    event.preventDefault();
    const email=root.querySelector('#email'), pass=root.querySelector('#password'), err=root.querySelector('#err');
    const btn=root.querySelector('button[type=submit]');
    const fail=message=>{err.hidden=false;err.textContent=message;};
    const problem=validateFields(email.value,pass.value);
    if(problem){fail(problem);return;}
    btn.disabled=true;err.hidden=true;
    try {
      const response=await requestPost('/api/acceso',{email:email.value.trim(),password:pass.value});
      if(response.status===401){fail('No se pudo iniciar sesión. Revisa tus datos o intenta más tarde.');return;}
      if(!response.ok || !(await loadPanel())) throw new Error('login');
      section='Resumen';dashboard();focusHeading();
    }catch{fail('No fue posible conectar. Vuelve a intentarlo.');}
    finally{btn.disabled=false;}
  });
}
function dashboard() {
  if(!panel){login();return;}
  const modules=makeModules(panel), movements=panel.movimientos;
  const m=modules[section]; const title=section==='Resumen'?'Resumen financiero':section;
  root.innerHTML='<div class="dash"><aside class="aside">'+brand+'<nav aria-label="Módulos">'+pages.map((x,i)=>'<button type="button" class="nav" data-page="'+i+'" '+(x===section?'aria-current="page"':'')+'>'+x+'</button>').join('')+'</nav><small>Prototipo · Datos ficticios</small></aside><main class="workspace"><div class="top"><div><p class="eyebrow">Espacio de finanzas</p><p class="muted">Cuenta de demostración</p></div><button class="logout">Cerrar sesión</button></div><div class="title-row"><h1>'+title+'</h1><p class="muted">'+(m?m.summary:'Movimiento y disponibilidad de diciembre de 2026.')+'</p><div><span class="pill">Datos de ejemplo · DOP</span></div></div>'+
    (m?'<section class="panel"><h2>Detalle</h2>'+table(m.head,m.rows)+'</section>':'<section class="stats" aria-label="Indicadores"><article class="tile"><p>Ingresos del período</p><strong>RD$ 248,500</strong></article><article class="tile"><p>Egresos del período</p><strong>RD$ 173,200</strong></article><article class="tile"><p>Flujo neto</p><strong>RD$ 75,300</strong></article></section><section class="panel"><h2>Movimientos recientes</h2>'+table(modules.Movimientos.head,movements)+'</section>')+'<footer>Vista preliminar. No conectada a cuentas reales.</footer></main></div>';
  root.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{section=pages[Number(b.dataset.page)];dashboard();focusHeading();}));
  root.querySelector('.logout').addEventListener('click',async event=>{
    const btn=event.currentTarget;
    btn.disabled=true;
    try{const r=await requestPost('/api/salir',{});if(!r.ok)throw new Error('logout');panel=null;section='Resumen';login();focusHeading();}
    catch{btn.disabled=false;btn.textContent='Reintentar cierre';}
  });
}
login();
try{if(await loadPanel()) dashboard();}catch{/* La pantalla de acceso presenta cualquier fallo al intentar entrar. */}
