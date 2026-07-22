/* =========================================================
   Estado en memoria (demo). En una app real esto se guarda
   cifrado en el dispositivo, no en un servidor externo.
   ========================================================= */
const APPS_DISPONIBLES = [
    { id:'banco1', nombre:'Mi Banco', icono:'🏦' },
    { id:'yape', nombre:'Billetera digital', icono:'💳' },
    { id:'correo', nombre:'Correo', icono:'✉️' },
    { id:'fotos', nombre:'Fotos', icono:'🖼️' },
    { id:'mensajes', nombre:'Mensajes', icono:'💬' },
    { id:'contactos', nombre:'Contactos', icono:'👤' },
    { id:'camara', nombre:'Cámara', icono:'📷' },
    { id:'ajustes', nombre:'Ajustes', icono:'⚙️' },
];

// Apps ficticias y genéricas para el modo señuelo — ninguna marca real,
// nada financiero. Solo para que la pantalla luzca como un celular normal.
const APPS_SEÑUELO = [
    { nombre:'Cámara', icono:'📷' },
    { nombre:'Notas', icono:'📝' },
    { nombre:'Calculadora', icono:'🧮' },
    { nombre:'Galería', icono:'🖼️' },
    { nombre:'Reloj', icono:'⏰' },
    { nombre:'Clima', icono:'⛅' },
    { nombre:'Navegador', icono:'🌐' },
    { nombre:'Ajustes', icono:'⚙️' },
];

const state = {
    pinReal: null,
    pinDecoy: null,
    appsProtegidas: [],
    intentosFallidos: 0,
    pinBuffer: '',
    log: [],
    appsBloqueadas: false,
};

/* ---------------- reloj ---------------- */
function actualizarReloj(){
    const ahora = new Date();
    const hora = ahora.toLocaleTimeString('es-PE', {hour:'2-digit', minute:'2-digit'});
    const fecha = ahora.toLocaleDateString('es-PE', {weekday:'long', day:'numeric', month:'long'});
    document.getElementById('clockLock').textContent = hora;
    document.getElementById('dateLock').textContent = fecha;
    const ch = document.getElementById('clockHome');
    if (ch) ch.textContent = hora;
    const cd = document.getElementById('clockDecoy');
    if (cd) cd.textContent = hora;
}
setInterval(actualizarReloj, 1000); actualizarReloj();

/* ---------------- configuración inicial ---------------- */
const picker = document.getElementById('appPicker');
APPS_DISPONIBLES.forEach(app => {
    const tag = document.createElement('span');
    tag.className = 'appTag';
    tag.innerHTML = `<span class="dot"></span> ${app.icono} ${app.nombre}`;
    tag.onclick = () => {
        tag.classList.toggle('selected');
        const idx = state.appsProtegidas.indexOf(app.id);
        if (idx === -1) state.appsProtegidas.push(app.id); else state.appsProtegidas.splice(idx,1);
    };
    picker.appendChild(tag);
});

function finalizarSetup(){
    const pinReal = document.getElementById('setupPinReal').value;
    const pinDecoy = document.getElementById('setupPinDecoy').value;
    if (pinReal.length !== 4){ alert('El PIN real debe tener 4 dígitos.'); return; }
    if (pinDecoy && pinDecoy === pinReal){ alert('El PIN señuelo debe ser distinto al real.'); return; }

    state.pinReal = pinReal;
    state.pinDecoy = pinDecoy || null;
    document.getElementById('setupScreen').style.display = 'none';
    registrarLog('config', 'Protección activada');
    renderAppGrid();
    bloquear();
}

/* ---------------- teclado numérico ---------------- */
const keypad = document.getElementById('keypad');
['1','2','3','4','5','6','7','8','9','','0','⌫'].forEach(k => {
    const btn = document.createElement('button');
    btn.className = k === '' ? 'key wide' : 'key';
    btn.textContent = k;
    btn.disabled = k === '';
    btn.onclick = () => onKeyPress(k);
    keypad.appendChild(btn);
});

function onKeyPress(k){
    if (k === '⌫'){ state.pinBuffer = state.pinBuffer.slice(0,-1); renderDots(); return; }
    if (state.pinBuffer.length >= 4) return;
    state.pinBuffer += k;
    renderDots();
    if (state.pinBuffer.length === 4) setTimeout(evaluarPin, 150);
}

function renderDots(){
    const box = document.getElementById('pinDots');
    box.innerHTML = '';
    for (let i=0;i<4;i++){
        const d = document.createElement('div');
        d.className = 'pindot' + (i < state.pinBuffer.length ? ' filled' : '');
        box.appendChild(d);
    }
}

function evaluarPin(){
    const intento = state.pinBuffer;
    state.pinBuffer = '';
    renderDots();

    if (intento === state.pinReal){
        state.intentosFallidos = 0;
        registrarLog('ok', 'Desbloqueo correcto');
        mostrarHome();
        return;
    }
    if (state.pinDecoy && intento === state.pinDecoy){
        registrarLog('decoy', 'PIN señuelo usado — se mostró pantalla vacía');
        mostrarDecoy();
        return;
    }

    state.intentosFallidos++;
    registrarLog('fail', `Intento fallido (${state.intentosFallidos})`);
    document.getElementById('attemptsWarning').textContent = `PIN incorrecto (${state.intentosFallidos} intento${state.intentosFallidos>1?'s':''})`;

    if (state.intentosFallidos >= 3){
        state.appsBloqueadas = true;
        registrarLog('fail', 'Apps sensibles bloqueadas automáticamente');
    }
}

/* ---------------- pantallas ---------------- */
function bloquear(){
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('decoyScreen').style.display = 'none';
    document.getElementById('lockScreen').style.display = 'flex';
    document.getElementById('attemptsWarning').textContent = '';
    state.pinBuffer = ''; renderDots();
}

function mostrarHome(){
    document.getElementById('lockScreen').style.display = 'none';
    document.getElementById('homeScreen').style.display = 'block';
    renderAppGrid();
    const banner = document.getElementById('statusBanner');
    if (state.intentosFallidos > 0){
        banner.className = 'banner alert';
        banner.textContent = `⚠️ ${state.intentosFallidos} intento(s) fallido(s) antes de este ingreso`;
    } else {
        banner.className = 'banner';
        banner.textContent = '✅ Sin intentos sospechosos';
    }
}

function mostrarDecoy(){
    document.getElementById('lockScreen').style.display = 'none';
    document.getElementById('decoyScreen').style.display = 'block';
    renderDecoyGrid();
}

function renderDecoyGrid(){
    const grid = document.getElementById('decoyGrid');
    grid.innerHTML = '';
    APPS_SEÑUELO.forEach(app => {
        const el = document.createElement('div');
        el.className = 'app-icon';
        el.innerHTML = `<div class="box">${app.icono}</div>${app.nombre}`;
        el.onclick = () => { /* apps ficticias, sin funcionalidad real */ };
        grid.appendChild(el);
    });
}

function renderAppGrid(){
    const grid = document.getElementById('appGrid');
    grid.innerHTML = '';
    APPS_DISPONIBLES.forEach(app => {
        const bloqueada = state.appsBloqueadas && state.appsProtegidas.includes(app.id);
        const el = document.createElement('div');
        el.className = 'app-icon' + (bloqueada ? ' locked' : '');
        el.innerHTML = `<div class="box">${app.icono}</div>${app.nombre}`;
        el.onclick = () => { if (bloqueada) alert('Esta app está bloqueada por intentos fallidos recientes. Ingresa tu PIN real para restaurarla desde el Registro.'); };
        grid.appendChild(el);
    });
}

/* ---------------- log ---------------- */
function registrarLog(tipo, texto){
    state.log.push({ tipo, texto, hora: new Date() });
}
function verLog(){
    const list = document.getElementById('logList');
    list.innerHTML = [...state.log].reverse().map(l => `
        <div class="logrow"><span class="badge ${l.tipo}">${l.tipo}</span>${l.texto} — ${l.hora.toLocaleTimeString()}</div>
    `).join('') || '<p style="color:var(--muted); font-size:13px;">Sin eventos aún.</p>';
    document.getElementById('logPanel').style.display = 'block';
}
function cerrarLog(){ document.getElementById('logPanel').style.display = 'none'; }
