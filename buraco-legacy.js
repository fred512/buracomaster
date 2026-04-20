// =============================================
//  BURACO MASTER — app.js (Firebase Edition)
// =============================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js';
import {
  getFirestore, collection, doc, setDoc, getDoc, getDocs,
  addDoc, updateDoc, deleteDoc, serverTimestamp, query, orderBy
} from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js';

// ─── Firebase Config ───────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyBgkeWfZPsXIWZpoMZTEzSuTn_UPvr80UI",
  authDomain: "buracomaster-c8864.firebaseapp.com",
  projectId: "buracomaster-c8864",
  storageBucket: "buracomaster-c8864.firebasestorage.app",
  messagingSenderId: "525644108535",
  appId: "1:525644108535:web:1654cae42ab35b8b31f9f2",
};

const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);
const gProvider = new GoogleAuthProvider();

// ─── Avatares ──────────────────────────────
const AVATARES = [
  { id: 'vovao', nome: 'Vovão', src: 'avatares/vovao.png', emoji: '🧓' },
  { id: 'rainha_av', nome: 'Rainha', src: 'avatares/rainha.png', emoji: '👩' },
  { id: 'jovem', nome: 'Jovem', src: 'avatares/jovem.png', emoji: '👨' },
  { id: 'garota', nome: 'Garota', src: 'avatares/garota.png', emoji: '👩‍🦰' },
  { id: 'vovo', nome: 'Vovó', src: 'avatares/vovo.png', emoji: '👵' },
  { id: 'malandro', nome: 'Malandro', src: 'avatares/malandro.png', emoji: '🎩' },
  { id: 'heroi', nome: 'Herói', src: 'avatares/heroi.png', emoji: '🦸' },
  { id: 'heroina', nome: 'Heroína', src: 'avatares/heroina.png', emoji: '🦸‍♀️' },
  { id: 'curinga', nome: 'Curinga', src: 'avatares/curinga.png', emoji: '🎭' },
  { id: 'rei', nome: 'Rei ♠', src: 'avatares/rei.png', emoji: '♠️' },
  { id: 'rainha_cop', nome: 'Rainha ♥', src: 'avatares/rainha_cop.png', emoji: '♥️' },
  { id: 'valete', nome: 'Valete ♣', src: 'avatares/valete.png', emoji: '♣️' },
];

// ─── Utilities ─────────────────────────────
const uid = () => auth.currentUser?.uid;

function avatarEl(avatarId, size = 36) {
  const av = AVATARES.find(a => a.id === avatarId) || AVATARES[0];
  return `<div class="avatar-sm" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.5)}px">
    <img src="${av.src}" alt="${av.emoji}"
      onerror="this.style.display='none';this.parentElement.textContent='${av.emoji}'">
  </div>`;
}

function calcRodada(r) {
  let pA = r.pontos_base_a || 0;
  let pB = r.pontos_base_b || 0;
  const batedor = r.batedor; // 'A', 'B', 'N', or null
  if (batedor === 'A') { pA += 100; pB -= (r.cartas_mao_b || 0); }
  else if (batedor === 'B') { pB += 100; pA -= (r.cartas_mao_a || 0); }
  else { pA -= (r.cartas_mao_a || 0); pB -= (r.cartas_mao_b || 0); }
  if (!r.morto_a) pA -= 100;
  if (!r.morto_b) pB -= 100;
  return { pA, pB };
}

function calcTotais(partida) {
  let tA = 0, tB = 0;
  return (partida.rodadas || []).map(r => {
    const { pA, pB } = calcRodada(r);
    tA += pA; tB += pB;
    return { ...r, pA, pB, totalA: tA, totalB: tB };
  });
}

function nomesDupla(ids, participantes) {
  return ids.map(id => {
    const p = participantes.find(p => p.id === id);
    return p ? p.nome.split(' ')[0] : '?';
  }).join(' & ');
}

// ─── DB Layer (Firestore) ──────────────────
const DB = {
  async getParticipantes() {
    const snap = await getDocs(collection(db, 'grupos', uid(), 'participantes'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },
  async saveParticipante(id, data) {
    if (id) {
      await updateDoc(doc(db, 'grupos', uid(), 'participantes', id), data);
      return id;
    } else {
      const ref = await addDoc(collection(db, 'grupos', uid(), 'participantes'), data);
      return ref.id;
    }
  },
  async deleteParticipante(id) {
    await deleteDoc(doc(db, 'grupos', uid(), 'participantes', id));
  },
  async getPartidas() {
    const q = query(collection(db, 'grupos', uid(), 'partidas'), orderBy('criadaEm', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },
  async getPartida(id) {
    const snap = await getDoc(doc(db, 'grupos', uid(), 'partidas', id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },
  async createPartida(data) {
    const ref = await addDoc(collection(db, 'grupos', uid(), 'partidas'), { ...data, criadaEm: serverTimestamp() });
    return ref.id;
  },
  async updatePartida(id, data) {
    await updateDoc(doc(db, 'grupos', uid(), 'partidas', id), data);
  },
  async getGrupoInfo() {
    const snap = await getDoc(doc(db, 'grupos', uid()));
    return snap.exists() ? snap.data() : null;
  },
};

// ─── Router ────────────────────────────────
const Router = {
  go(hash) { window.location.hash = hash; },
  current() { return window.location.hash || '#dashboard'; },
};

// ─── App Controller ────────────────────────
const App = {
  grupoNome: '',
  participantesCache: [],
  _batedorSelecionado: 'A',

  init() {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        const info = await DB.getGrupoInfo();
        App.grupoNome = info?.nome || user.displayName || user.email;
        App.showMainApp();
      } else {
        App.showAuthScreen();
      }
    });
    window.addEventListener('hashchange', () => {
      if (auth.currentUser) App.render();
    });
  },

  showAuthScreen() {
    document.getElementById('bottom-nav').classList.add('hidden');
    document.getElementById('btn-back').classList.add('hidden');
    document.getElementById('header-actions').innerHTML = '';
    document.getElementById('page-title').textContent = 'Buraco Master';
    document.getElementById('page-icon').textContent = '🃏';
    document.getElementById('main').innerHTML = Screens.auth();
    document.querySelectorAll('.suit-decor').forEach(e => e.remove());
    document.getElementById('app').insertAdjacentHTML('beforeend',
      `<div class="suit-decor tl">♠</div><div class="suit-decor br">♦</div>`);
  },

  showMainApp() {
    document.getElementById('bottom-nav').classList.remove('hidden');
    App.render();
  },

  async render() {
    const hash = Router.current();
    const main = document.getElementById('main');
    const btnBack = document.getElementById('btn-back');
    const headerActions = document.getElementById('header-actions');
    const pageTitle = document.getElementById('page-title');
    const pageIcon = document.getElementById('page-icon');

    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', hash.startsWith('#' + el.dataset.page));
    });
    document.querySelectorAll('.fab').forEach(el => el.remove());
    headerActions.innerHTML = '';
    btnBack.classList.add('hidden');

    main.innerHTML = `<div class="empty-state"><div class="empty-icon">🃏</div><p>Carregando...</p></div>`;

    let content = '';

    if (hash === '#dashboard' || hash === '') {
      pageTitle.textContent = App.grupoNome || 'Dashboard';
      pageIcon.textContent = '🃏';
      content = await Screens.dashboard();
    } else if (hash === '#participantes') {
      pageTitle.textContent = 'Jogadores';
      pageIcon.textContent = '👥';
      content = await Screens.participantes();
      App._addFab(() => App.openAddParticipante());
    } else if (hash === '#partidas') {
      pageTitle.textContent = 'Partidas';
      pageIcon.textContent = '🃏';
      content = await Screens.partidas();
      App._addFab(() => App.openAddPartida());
    } else if (hash === '#config') {
      pageTitle.textContent = 'Configurações';
      pageIcon.textContent = '⚙️';
      content = Screens.config();
    } else if (hash.startsWith('#partida/')) {
      const id = hash.split('/')[1];
      btnBack.classList.remove('hidden');
      pageTitle.textContent = 'Partida';
      pageIcon.textContent = '🎯';
      content = await Screens.partidaAtiva(id);
      const p = await DB.getPartida(id);
      if (p && p.status === 'em_andamento') App._addFab(() => App.openNovaRodada(id));
    } else {
      content = await Screens.dashboard();
    }

    main.innerHTML = `<div class="anim-in">${content}</div>`;
    if (!document.querySelector('.suit-decor')) {
      document.getElementById('app').insertAdjacentHTML('beforeend',
        `<div class="suit-decor tl">♠</div><div class="suit-decor br">♦</div>`);
    }
  },

  _addFab(fn) {
    const btn = document.createElement('button');
    btn.className = 'fab';
    btn.innerHTML = '+';
    btn.addEventListener('click', fn);
    document.getElementById('app').appendChild(btn);
  },

  goBack() { window.history.back(); },

  openModal(html) {
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-overlay').classList.remove('hidden');
  },
  closeModal(e) {
    if (!e || e.target === document.getElementById('modal-overlay')) {
      document.getElementById('modal-overlay').classList.add('hidden');
    }
  },

  // ── AUTH ──────────────────────────────────
  showTab(tab) {
    document.getElementById('tab-criar').classList.toggle('active', tab === 'criar');
    document.getElementById('tab-entrar').classList.toggle('active', tab === 'entrar');
    document.getElementById('form-criar').classList.toggle('hidden', tab !== 'criar');
    document.getElementById('form-entrar').classList.toggle('hidden', tab !== 'entrar');
  },

  async criarGrupo() {
    const nome = document.getElementById('a-nome').value.trim();
    const email = document.getElementById('a-email-c').value.trim();
    const senha = document.getElementById('a-senha-c').value;
    const conf = document.getElementById('a-senha-c2').value;
    if (!nome || !email || !senha) return alert('Preencha todos os campos.');
    if (senha !== conf) return alert('As senhas não coincidem.');
    if (senha.length < 6) return alert('Senha mínima: 6 caracteres.');
    try {
      App._setBtnLoading('btn-criar', true);
      const cred = await createUserWithEmailAndPassword(auth, email, senha);
      await updateProfile(cred.user, { displayName: nome });
      await setDoc(doc(db, 'grupos', cred.user.uid), { nome, email, criadoEm: serverTimestamp() });
    } catch (e) {
      App._setBtnLoading('btn-criar', false);
      alert('Erro: ' + App._firebaseError(e.code));
    }
  },

  async entrarEmail() {
    const email = document.getElementById('a-email-e').value.trim();
    const senha = document.getElementById('a-senha-e').value;
    if (!email || !senha) return alert('Preencha todos os campos.');
    try {
      App._setBtnLoading('btn-entrar', true);
      await signInWithEmailAndPassword(auth, email, senha);
    } catch (e) {
      App._setBtnLoading('btn-entrar', false);
      alert('Erro: ' + App._firebaseError(e.code));
    }
  },

  async entrarGoogle() {
    try {
      const cred = await signInWithPopup(auth, gProvider);
      const grupoRef = doc(db, 'grupos', cred.user.uid);
      const snap = await getDoc(grupoRef);
      if (!snap.exists()) {
        const nome = cred.user.displayName || 'Meu Grupo';
        await setDoc(grupoRef, { nome, criadoEm: serverTimestamp() });
      }
    } catch (e) {
      alert('Erro Google: ' + e.message);
    }
  },

  async logout() {
    if (!confirm('Sair do grupo?')) return;
    await signOut(auth);
    window.location.href = window.location.pathname;
  },

  _setBtnLoading(id, loading) {
    const el = document.getElementById(id);
    if (el) { el.disabled = loading; el.textContent = loading ? 'Aguarde...' : el.dataset.label; }
  },

  _firebaseError(code) {
    const map = {
      'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
      'auth/invalid-email': 'E-mail inválido.',
      'auth/wrong-password': 'Senha incorreta.',
      'auth/user-not-found': 'Nenhuma conta com este e-mail.',
      'auth/weak-password': 'Senha muito fraca (mínimo 6 caracteres).',
      'auth/invalid-credential': 'E-mail ou senha incorretos.',
    };
    return map[code] || code;
  },

  // ── PARTICIPANTES ─────────────────────────
  async openAddParticipante(id = null) {
    const lista = await DB.getParticipantes();
    const p = id ? lista.find(x => x.id === id) : null;
    const avatarGrid = AVATARES.map(av => `
      <div class="avatar-option ${p && p.avatar === av.id ? 'selected' : ''}"
           data-avatar="${av.id}" onclick="App._selectAvatar(this)">
        <img src="${av.src}" alt="${av.emoji}"
          onerror="this.textContent='${av.emoji}';this.style.fontSize='36px'">
        <span>${av.nome}</span>
      </div>`).join('');
    App.openModal(`
      <h2 class="modal-title">${p ? 'Editar Jogador' : 'Novo Jogador'}</h2>
      <div class="form-group">
        <label class="form-label">Nome *</label>
        <input id="f-nome" class="form-input" type="text" placeholder="Nome" value="${p ? p.nome : ''}">
      </div>
      <div class="form-group">
        <label class="form-label">Celular</label>
        <input id="f-cel" class="form-input" type="tel" placeholder="(27) 99999-9999" value="${p ? p.celular || '' : ''}">
      </div>
      <div class="form-group">
        <label class="form-label">Avatar</label>
        <div class="avatar-grid">${avatarGrid}</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:8px">
        ${p ? `<button class="btn btn-danger btn-sm" style="flex:0;min-width:90px" onclick="App.deleteParticipante('${id}')">Excluir</button>` : ''}
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="App.saveParticipante('${id || ''}')">Salvar</button>
      </div>`);
  },

  _selectAvatar(el) {
    document.querySelectorAll('.avatar-option').forEach(e => e.classList.remove('selected'));
    el.classList.add('selected');
  },

  async saveParticipante(id) {
    const nome = document.getElementById('f-nome').value.trim();
    if (!nome) return alert('Informe o nome.');
    const celular = document.getElementById('f-cel').value.trim();
    const avEl = document.querySelector('.avatar-option.selected');
    const avatar = avEl ? avEl.dataset.avatar : AVATARES[0].id;
    await DB.saveParticipante(id || null, { nome, celular, avatar });
    App.closeModal();
    App.render();
  },

  async deleteParticipante(id) {
    if (!confirm('Excluir jogador?')) return;
    await DB.deleteParticipante(id);
    App.closeModal();
    App.render();
  },

  // ── PARTIDAS ──────────────────────────────
  async openAddPartida() {
    const lista = await DB.getParticipantes();
    if (lista.length < 4) return alert('Cadastre pelo menos 4 jogadores antes.');
    const opts = lista.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    App.openModal(`
      <h2 class="modal-title">Nova Partida</h2>
      <div class="form-group">
        <label class="form-label">Dupla A — Jogador 1</label>
        <select id="f-a1" class="form-input">${opts}</select>
      </div>
      <div class="form-group">
        <label class="form-label">Dupla A — Jogador 2</label>
        <select id="f-a2" class="form-input">${opts}</select>
      </div>
      <div class="form-group">
        <label class="form-label">Dupla B — Jogador 1</label>
        <select id="f-b1" class="form-input">${opts}</select>
      </div>
      <div class="form-group">
        <label class="form-label">Dupla B — Jogador 2</label>
        <select id="f-b2" class="form-input">${opts}</select>
      </div>
      <div class="form-group">
        <label class="form-label">Pontuação para Vencer</label>
        <input id="f-meta" class="form-input" type="number" value="3000" min="500" step="500">
      </div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="App.savePartida()">Iniciar</button>
      </div>`);
    if (lista.length >= 4) {
      document.getElementById('f-a1').value = lista[0].id;
      document.getElementById('f-a2').value = lista[1].id;
      document.getElementById('f-b1').value = lista[2].id;
      document.getElementById('f-b2').value = lista[3].id;
    }
  },

  async savePartida() {
    const a1 = document.getElementById('f-a1').value;
    const a2 = document.getElementById('f-a2').value;
    const b1 = document.getElementById('f-b1').value;
    const b2 = document.getElementById('f-b2').value;
    const meta = parseInt(document.getElementById('f-meta').value) || 3000;
    if (new Set([a1, a2, b1, b2]).size < 4) return alert('Selecione 4 jogadores diferentes.');
    const id = await DB.createPartida({ duplaA: [a1, a2], duplaB: [b1, b2], pontuacao_alvo: meta, rodadas: [], status: 'em_andamento', vencedor: null });
    App.closeModal();
    Router.go('#partida/' + id);
  },

  // ── RODADA ───────────────────────────────
  openNovaRodada(partidaId) {
    App._batedorSelecionado = 'A';
    App.openModal(`
      <h2 class="modal-title">⚡ Nova Rodada</h2>
      <div class="form-group">
        <label class="form-label">Quem Bateu?</label>
        <div class="toggle-group">
          <button class="toggle-btn selected" id="bat-A" onclick="App._selBat('A')">Dupla A</button>
          <button class="toggle-btn" id="bat-N" onclick="App._selBat('N')">Ninguém</button>
          <button class="toggle-btn" id="bat-B" onclick="App._selBat('B')">Dupla B</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Morto</label>
        <div class="switch-row">
          <span class="switch-label">Dupla A pegou o Morto?</span>
          <label class="switch"><input type="checkbox" id="morto-a" checked><span class="switch-slider"></span></label>
        </div>
        <div class="switch-row">
          <span class="switch-label">Dupla B pegou o Morto?</span>
          <label class="switch"><input type="checkbox" id="morto-b" checked><span class="switch-slider"></span></label>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">✨ Pontos Baixados (Mesa + Canastras)</label>
        <div style="display:grid;grid-template-columns:1fr auto 1fr auto;gap:8px;align-items:flex-end">
          <div><label class="form-label" style="font-size:.72rem">Dupla A</label>
            <input id="pts-a" class="form-input" type="number" min="0" value="0"></div>
          <button class="btn btn-ghost btn-sm" style="white-space:nowrap;flex-shrink:0" onclick="App.scanMesa('A')">📷</button>
          <div><label class="form-label" style="font-size:.72rem">Dupla B</label>
            <input id="pts-b" class="form-input" type="number" min="0" value="0"></div>
          <button class="btn btn-ghost btn-sm" style="white-space:nowrap;flex-shrink:0" onclick="App.scanMesa('B')">📷</button>
        </div>
      </div>
      <div id="mao-section-a" class="form-group hidden">
        <label class="form-label" style="color:#ef9a9a">🃏 Cartas na Mão — Dupla A (desconto)</label>
        <div style="display:flex;gap:8px;align-items:flex-end">
          <input id="mao-a" class="form-input" type="number" min="0" value="0" style="flex:1">
          <button class="btn btn-ghost btn-sm" style="white-space:nowrap;flex-shrink:0" onclick="App.scanCartas('A')">📷 Escanear</button>
        </div>
      </div>
      <div id="mao-section-b" class="form-group hidden">
        <label class="form-label" style="color:#ef9a9a">🃏 Cartas na Mão — Dupla B (desconto)</label>
        <div style="display:flex;gap:8px;align-items:flex-end">
          <input id="mao-b" class="form-input" type="number" min="0" value="0" style="flex:1">
          <button class="btn btn-ghost btn-sm" style="white-space:nowrap;flex-shrink:0" onclick="App.scanCartas('B')">📷 Escanear</button>
        </div>
      </div>
      <p style="font-size:.72rem;color:var(--text-muted);margin-top:6px">
        ℹ️ Batida +100, Morto −100, Cartas na mão descontadas automaticamente
      </p>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="App.saveRodada('${partidaId}')">Confirmar</button>
      </div>`);
    App._updateMaoSections();
  },

  _selBat(v) {
    App._batedorSelecionado = v;
    ['A', 'N', 'B'].forEach(k => {
      const el = document.getElementById('bat-' + k);
      if (el) el.classList.toggle('selected', k === v);
    });
    App._updateMaoSections();
  },

  _updateMaoSections() {
    const v = App._batedorSelecionado;
    const maoA = document.getElementById('mao-section-a');
    const maoB = document.getElementById('mao-section-b');
    if (!maoA || !maoB) return;
    maoA.classList.toggle('hidden', v === 'A'); // Show A's hand when B batted or nobody
    maoB.classList.toggle('hidden', v === 'B'); // Show B's hand when A batted or nobody
  },

  async scanCartas(dupla) {
    const geminiKey = localStorage.getItem('geminiKey');
    if (!geminiKey) return alert('Configure sua chave Gemini em ⚙️ Configurações primeiro.');
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*'; input.capture = 'environment';
    input.onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const base64 = ev.target.result.split(',')[1];
        const fieldId = 'mao-' + dupla.toLowerCase();
        const secId = 'mao-section-' + dupla.toLowerCase();
        const btn = document.querySelector(`#${secId} button`);
        const orig = btn.textContent; btn.textContent = '⏳ Analisando...'; btn.disabled = true;
        try {
          const result = await Gemini.scanCartas(base64, geminiKey);
          document.getElementById(fieldId).value = result.total_pontos;
          alert(`Cartas: ${result.cartas.join(', ')}\nTotal: ${result.total_pontos} pts`);
        } catch (ex) { alert('Erro: ' + ex.message); }
        finally { btn.textContent = orig; btn.disabled = false; }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  },

  async scanMesa(dupla) {
    const geminiKey = localStorage.getItem('geminiKey');
    if (!geminiKey) return alert('Configure sua chave Gemini em ⚙️ Configurações primeiro.');
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*'; input.capture = 'environment';
    input.onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const base64 = ev.target.result.split(',')[1];
        const fieldId = 'pts-' + dupla.toLowerCase();
        const btn = document.querySelector(`[onclick="App.scanMesa('${dupla}')"]`);
        const orig = btn.textContent; btn.textContent = '⏳'; btn.disabled = true;
        try {
          const result = await Gemini.scanMesa(base64, geminiKey);
          document.getElementById(fieldId).value = result.total;

          // Mostra detalhes das canastras
          let detalhe = `🃏 Cartas na mesa: ${result.cartas_total} pts\n`;
          if (result.canastras && result.canastras.length > 0) {
            detalhe += `\n🏅 Canastras encontradas:\n`;
            result.canastras.forEach(c => {
              const emoji = c.tipo === 'limpa' ? '✅ Limpa' : c.tipo === 'real' ? '👑 Real' : '⚠️ Suja';
              detalhe += `  ${emoji} (+${c.bonus} pts): ${c.cartas.join(', ')}\n`;
            });
            detalhe += `\nBônus canastras: +${result.bonus_canastras} pts`;
          } else {
            detalhe += `\n⚠️ Nenhuma canastra detectada (−300 pts aplicado no cálculo)`;
          }
          detalhe += `\n\n💰 TOTAL: ${result.total} pts`;
          alert(detalhe);
        } catch (ex) { alert('Erro ao escanear mesa: ' + ex.message); }
        finally { btn.textContent = orig; btn.disabled = false; }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  },

  saveGeminiKey() {
    const key = document.getElementById('gemini-key')?.value?.trim();
    if (!key) return alert('Informe a chave.');
    localStorage.setItem('geminiKey', key);
    alert('Chave Gemini salva! ✅ Agora pode escanear cartas.');
  },

  async saveRodada(partidaId) {
    const pA = parseInt(document.getElementById('pts-a').value) || 0;
    const pB = parseInt(document.getElementById('pts-b').value) || 0;
    const mortoA = document.getElementById('morto-a').checked;
    const mortoB = document.getElementById('morto-b').checked;
    const maoA = parseInt(document.getElementById('mao-a')?.value) || 0;
    const maoB = parseInt(document.getElementById('mao-b')?.value) || 0;
    const batedor = App._batedorSelecionado === 'N' ? 'N' : App._batedorSelecionado;
    const partida = await DB.getPartida(partidaId);
    if (!partida) return;
    const rodadas = [...(partida.rodadas || []), {
      numero: (partida.rodadas?.length || 0) + 1,
      batedor, morto_a: mortoA, morto_b: mortoB,
      pontos_base_a: pA, pontos_base_b: pB,
      cartas_mao_a: maoA, cartas_mao_b: maoB,
    }];
    const totais = calcTotais({ rodadas });
    const last = totais[totais.length - 1];
    const dados = { rodadas };
    if (last.totalA >= partida.pontuacao_alvo || last.totalB >= partida.pontuacao_alvo) {
      dados.status = 'finalizada';
      dados.vencedor = last.totalA > last.totalB ? 'A' : last.totalB > last.totalA ? 'B' : 'empate';
    }
    await DB.updatePartida(partidaId, dados);
    App.closeModal();
    App.render();
  },
};

// ─── Screens ───────────────────────────────
const Screens = {

  auth() {
    return `
      <div style="text-align:center;padding:32px 0 20px">
        <div style="font-size:4rem">🃏</div>
        <h2 style="font-size:1.8rem;font-weight:900;color:var(--gold-light);margin-top:8px">Buraco Master</h2>
        <p style="color:var(--text-muted);font-size:.9rem;margin-top:4px">Controle de partidas e ranking</p>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div style="display:flex;gap:0;margin-bottom:20px;border-bottom:2px solid rgba(255,255,255,.1)">
          <button id="tab-criar" class="tab-btn active" onclick="App.showTab('criar')">Criar Grupo</button>
          <button id="tab-entrar" class="tab-btn" onclick="App.showTab('entrar')">Entrar</button>
        </div>

        <!-- CRIAR GRUPO -->
        <div id="form-criar">
          <div class="form-group">
            <label class="form-label">Nome do Grupo *</label>
            <input id="a-nome" class="form-input" type="text" placeholder="Ex: Família Silva">
          </div>
          <div class="form-group">
            <label class="form-label">E-mail *</label>
            <input id="a-email-c" class="form-input" type="email" placeholder="seu@email.com">
          </div>
          <div class="form-group">
            <label class="form-label">Senha *</label>
            <input id="a-senha-c" class="form-input" type="password" placeholder="Mínimo 6 caracteres">
          </div>
          <div class="form-group">
            <label class="form-label">Confirmar Senha *</label>
            <input id="a-senha-c2" class="form-input" type="password" placeholder="Repita a senha">
          </div>
          <button id="btn-criar" class="btn btn-primary" data-label="Criar Grupo" onclick="App.criarGrupo()">Criar Grupo</button>
        </div>

        <!-- ENTRAR -->
        <div id="form-entrar" class="hidden">
          <div class="form-group">
            <label class="form-label">E-mail</label>
            <input id="a-email-e" class="form-input" type="email" placeholder="seu@email.com">
          </div>
          <div class="form-group">
            <label class="form-label">Senha</label>
            <input id="a-senha-e" class="form-input" type="password" placeholder="Sua senha">
          </div>
          <button id="btn-entrar" class="btn btn-primary" data-label="Entrar" onclick="App.entrarEmail()">Entrar</button>
        </div>
      </div>

      <div style="text-align:center;margin-bottom:20px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;color:var(--text-muted);font-size:.8rem">
          <div style="flex:1;height:1px;background:rgba(255,255,255,.15)"></div>
          ou
          <div style="flex:1;height:1px;background:rgba(255,255,255,.15)"></div>
        </div>
        <button class="btn btn-ghost" onclick="App.entrarGoogle()" style="display:flex;align-items:center;justify-content:center;gap:10px">
          <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#EA4335" d="M5.26 9.77A7.49 7.49 0 0112 4.5c1.8 0 3.4.65 4.67 1.7L19.9 3C17.95 1.15 15.1 0 12 0 7.32 0 3.26 2.78 1.26 6.87l4 3.1z"/><path fill="#34A853" d="M12 19.5a7.49 7.49 0 01-6.76-4.3l-4 3.1C3.22 21.2 7.29 24 12 24c3 0 5.84-1.07 7.94-2.98l-3.83-2.98A7.41 7.41 0 0112 19.5z"/><path fill="#FBBC04" d="M19.14 21.02l-3.83-2.98A7.41 7.41 0 0016.5 15H12V9h11.5c.16.64.25 1.31.25 2 0 3.44-1.23 6.57-3.61 8.95L19.14 21z"/><path fill="#4285F4" d="M24 11H12V9H1.26l-.01.02A12.04 12.04 0 000 12c0 1.4.25 2.73.71 3.97L12 15V11h12z"/></svg>
          Continuar com Google
        </button>
      </div>`;
  },

  async dashboard() {
    const participantes = await DB.getParticipantes();
    const partidas = await DB.getPartidas();
    const ativas = partidas.filter(p => p.status === 'em_andamento');

    const ranking = participantes.map(p => {
      const minhas = partidas.filter(pt => pt.status === 'finalizada' && [...pt.duplaA, ...pt.duplaB].includes(p.id));
      const vitorias = minhas.filter(pt => pt.vencedor === (pt.duplaA.includes(p.id) ? 'A' : 'B')).length;
      return { ...p, vitorias, total: minhas.length };
    }).sort((a, b) => b.vitorias - a.vitorias || b.total - a.total);

    const rankHtml = ranking.length === 0
      ? `<p style="color:var(--text-muted);text-align:center;padding:20px">Nenhuma partida finalizada ainda.</p>`
      : `<table class="ranking-table"><thead><tr><th>#</th><th>Jogador</th><th>🏆</th><th>Jogadas</th></tr></thead><tbody>
          ${ranking.map((p, i) => {
        const cls = i === 0 ? 'first' : i === 1 ? 'second' : i === 2 ? 'third' : '';
        return `<tr><td><span class="rank-pos ${cls}">${i + 1}</span></td>
              <td><div class="player-row">${avatarEl(p.avatar, 34)}<span>${p.nome}</span></div></td>
              <td style="font-weight:900;color:var(--gold-light)">${p.vitorias}</td>
              <td style="color:var(--text-muted)">${p.total}</td></tr>`;
      }).join('')}</tbody></table>`;

    return `
      <div class="stats-grid">
        <div class="stat-chip"><span class="stat-num">${participantes.length}</span><div class="stat-label">Jogadores</div></div>
        <div class="stat-chip"><span class="stat-num">${partidas.length}</span><div class="stat-label">Partidas</div></div>
        <div class="stat-chip"><span class="stat-num">${ativas.length}</span><div class="stat-label">Em Jogo</div></div>
      </div>
      <p class="section-title">🏆 Ranking</p>
      <div class="card">${rankHtml}</div>
      ${ativas.length > 0 ? `<p class="section-title" style="margin-top:20px">▶ Em Andamento</p>
        ${await Promise.all(ativas.map(p => Screens._partidaCard(p, participantes))).then(r => r.join(''))}` : ''}`;
  },

  async participantes() {
    const lista = await DB.getParticipantes();
    if (!lista.length) return `<div class="empty-state"><div class="empty-icon">👥</div><p>Toque em <strong>+</strong> para adicionar jogadores.</p></div>`;
    return `<p class="section-title">👥 Jogadores (${lista.length})</p>
      ${lista.map(p => `
        <div class="player-item" onclick="App.openAddParticipante('${p.id}')">
          ${avatarEl(p.avatar, 48)}
          <div class="player-info">
            <div class="player-name">${p.nome}</div>
            <div class="player-sub">${p.celular || 'Sem celular'}</div>
          </div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="opacity:.4"><path d="M9 18l6-6-6-6"/></svg>
        </div>`).join('')}`;
  },

  async partidas() {
    const lista = await DB.getPartidas();
    const participantes = await DB.getParticipantes();
    if (!lista.length) return `<div class="empty-state"><div class="empty-icon">🃏</div><p>Toque em <strong>+</strong> para criar uma partida.</p></div>`;
    const ativas = lista.filter(p => p.status === 'em_andamento');
    const finais = lista.filter(p => p.status === 'finalizada');
    const cards = await Promise.all([
      ...ativas.map(p => Screens._partidaCard(p, participantes)),
      ...finais.map(p => Screens._partidaCard(p, participantes)),
    ]);
    return `
      ${ativas.length ? `<p class="section-title">▶ Em Andamento</p>${cards.slice(0, ativas.length).join('')}` : ''}
      ${finais.length ? `<p class="section-title" style="margin-top:${ativas.length ? 16 : 0}px">✅ Finalizadas</p>${cards.slice(ativas.length).join('')}` : ''}`;
  },

  async _partidaCard(p, participantes) {
    const totais = calcTotais(p);
    const last = totais[totais.length - 1];
    const tA = last ? last.totalA : 0;
    const tB = last ? last.totalB : 0;
    const nA = nomesDupla(p.duplaA, participantes);
    const nB = nomesDupla(p.duplaB, participantes);
    const badgeCls = p.status === 'em_andamento' ? 'badge-yellow' : 'badge-green';
    const badgeTxt = p.status === 'em_andamento' ? 'Em jogo' : 'Finalizada';
    return `<div class="card" style="margin-bottom:10px;cursor:pointer" onclick="Router.go('#partida/${p.id}')">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div style="font-size:.8rem;color:var(--text-muted)">${p.rodadas?.length || 0} rodadas</div>
        <span class="badge ${badgeCls}">${badgeTxt}</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px">
        <div style="text-align:center"><div style="font-size:.82rem;color:var(--text-muted)">${nA}</div><div style="font-size:1.6rem;font-weight:900;color:var(--gold-light)">${tA}</div></div>
        <div style="font-size:1.2rem;color:var(--text-muted);font-weight:900">VS</div>
        <div style="text-align:center"><div style="font-size:.82rem;color:var(--text-muted)">${nB}</div><div style="font-size:1.6rem;font-weight:900;color:var(--gold-light)">${tB}</div></div>
      </div></div>`;
  },

  async partidaAtiva(id) {
    const partida = await DB.getPartida(id);
    if (!partida) return '<p>Partida não encontrada.</p>';
    const participantes = await DB.getParticipantes();
    const rodadas = calcTotais(partida);
    const last = rodadas[rodadas.length - 1];
    const tA = last ? last.totalA : 0;
    const tB = last ? last.totalB : 0;
    const meta = partida.pontuacao_alvo;
    const pctA = Math.min(100, Math.round(Math.max(0, tA) / meta * 100));
    const pctB = Math.min(100, Math.round(Math.max(0, tB) / meta * 100));
    const nA = nomesDupla(partida.duplaA, participantes);
    const nB = nomesDupla(partida.duplaB, participantes);

    const vencedorBadge = partida.status === 'finalizada' ? `
      <div style="text-align:center;margin-bottom:16px">
        <div style="background:rgba(255,215,0,.15);border:2px solid gold;border-radius:var(--radius);padding:12px 20px">
          <div style="font-size:1.5rem">🏆</div>
          <div style="font-weight:900;color:var(--gold-light)">${partida.vencedor === 'empate' ? 'Empate!' : `Dupla ${partida.vencedor} Venceu!`}</div>
        </div></div>` : '';

    const tabelaRows = rodadas.length === 0
      ? `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:20px">Nenhuma rodada ainda</td></tr>`
      : rodadas.map(r => `<tr>
          <td class="round-num">${r.numero}${r.batedor ? ` ⚡${r.batedor}` : ''}</td>
          <td class="pts" style="${r.pA < 0 ? 'color:#ef9a9a' : ''}">${r.pA >= 0 ? '+' : ''}${r.pA}</td>
          <td class="total">${r.totalA}</td>
          <td class="pts" style="${r.pB < 0 ? 'color:#ef9a9a' : ''}">${r.pB >= 0 ? '+' : ''}${r.pB}</td>
          <td class="total">${r.totalB}</td></tr>`).join('');

    return `
      ${vencedorBadge}
      <div class="duplas-header">
        <div class="dupla-info">
          <div class="dupla-avatars">
            ${avatarEl(participantes.find(p => p.id === partida.duplaA[0])?.avatar, 40)}
            ${avatarEl(participantes.find(p => p.id === partida.duplaA[1])?.avatar, 40)}
          </div>
          <div class="dupla-name">${nA}</div>
          <div class="dupla-score">${tA}</div>
        </div>
        <div class="vs-badge">VS</div>
        <div class="dupla-info">
          <div class="dupla-avatars">
            ${avatarEl(participantes.find(p => p.id === partida.duplaB[0])?.avatar, 40)}
            ${avatarEl(participantes.find(p => p.id === partida.duplaB[1])?.avatar, 40)}
          </div>
          <div class="dupla-name">${nB}</div>
          <div class="dupla-score">${tB}</div>
        </div>
      </div>
      <div class="progress-wrap">
        <div class="progress-label">
          <span>A: ${pctA}%</span><span>Meta: ${meta}</span><span>B: ${pctB}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill a" style="width:${pctA}%;float:left"></div>
          <div class="progress-fill b" style="width:${pctB}%;float:right"></div>
        </div>
      </div>
      <p class="section-title">${rodadas.length} rodadas</p>
      <div class="card" style="padding:0;overflow:hidden">
        <div class="score-table-wrap">
          <table class="score-table">
            <thead><tr><th>Rodada</th><th>Pts A</th><th>Total A</th><th>Pts B</th><th>Total B</th></tr></thead>
            <tbody>${tabelaRows}</tbody>
            ${rodadas.length > 0 ? `<tfoot><tr class="total-row"><td>TOTAL</td><td></td><td class="total">${tA}</td><td></td><td class="total">${tB}</td></tr></tfoot>` : ''}
          </table>
        </div>
      </div>`;
  },

  config() {
    const user = auth.currentUser;
    const key = localStorage.getItem('geminiKey') || '';
    return `
      <p class="section-title">⚙️ Configurações</p>
      <div class="card" style="margin-bottom:16px">
        <div style="display:flex;align-items:center;gap:14px">
          <div style="font-size:3rem">🃏</div>
          <div>
            <div style="font-weight:700;font-size:1.1rem">${App.grupoNome}</div>
            <div style="font-size:.8rem;color:var(--text-muted)">${user?.email || 'Login via Google'}</div>
          </div>
        </div>
      </div>
      <p class="section-title" style="margin-top:20px">🤖 Gemini AI — Leitura de Cartas</p>
      <div class="card" style="margin-bottom:16px">
        <div class="form-group">
          <label class="form-label">Chave da API Gemini</label>
          <input id="gemini-key" class="form-input" type="password" placeholder="AIzaSy..." value="${key}">
          <p style="font-size:.72rem;color:var(--text-muted);margin-top:6px">Obtenha grátis em <a href="https://ai.google.dev" target="_blank" style="color:var(--gold)">ai.google.dev</a> (1500 req/dia)</p>
        </div>
        <button class="btn btn-primary" style="width:auto" onclick="App.saveGeminiKey()">💾 Salvar Chave</button>
      </div>
      <button class="btn btn-danger" onclick="App.logout()">Sair do Grupo</button>`;
  },
};

// ─── Gemini Vision API ─────────────────────
const Gemini = {
  async scanCartas(base64, apiKey) {
    const prompt = `Você é especialista em cartas de baralho. Analise a imagem e identifique as cartas visíveis (especialmente as cartas na mão do jogador).
Calcule o total de pontos seguindo as regras do jogo Buraco:
- Joker (Curinga): 50 pontos
- 2 (carta coringa/wildcard): 20 pontos
- Ás (A): 15 pontos
- 8, 9, 10, Valete (J), Dama (Q), Rei (K): 10 pontos cada
- 3, 4, 5, 6, 7: 5 pontos cada

Responda APENAS com JSON válido, sem texto adicional:
{"cartas": ["A♠", "K♥", "7♣"], "total_pontos": 30}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: 'image/jpeg', data: base64 } }
            ]
          }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 256 }
        })
      }
    );
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Erro na API Gemini (' + response.status + ')');
    }
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Resposta inválida da IA: ' + text.slice(0, 100));
    return JSON.parse(match[0]);
  },

  async scanMesa(base64, apiKey) {
    const prompt = `Você é especialista em cartas de baralho e no jogo Buraco.
Analise a imagem e identifique TODAS as cartas visíveis na mesa (cartas baixadas/abertas).

Regras do Buraco para CANASTRAS:
- Canastra = grupo de 7 ou mais cartas do MESMO VALOR
- Canastra LIMPA: sem nenhum coringa/2 coringa → bônus +200 pts
- Canastra SUJA: com exatamente 1 coringa/2 coringa → bônus +100 pts  
- Canastra REAL: sequência de 7+ cartas do mesmo naipe em ordem → bônus +500 pts
- Obs: o 2 vermelho (2♥ e 2♦) funciona como coringa

Valor de cada carta (para somar pontos da mesa):
- Joker/Curinga: 20 pts
- 2 (qualquer): 20 pts
- Ás (A): 15 pts
- 8, 9, 10, J, Q, K: 10 pts cada
- 3, 4, 5, 6, 7: 5 pts cada

PRESTAR ATENÇÃO: some o valor de TODAS as cartas na mesa, incluindo as que fazem parte de canastras.

Responda APENAS com JSON válido, sem texto adicional:
{
  "cartas_total": <soma pontos de todas as cartas>,
  "canastras": [
    { "tipo": "limpa"|"suja"|"real", "cartas": ["7♠","7♥",...], "bonus": 200 }
  ],
  "bonus_canastras": <soma dos bonus>,
  "total": <cartas_total + bonus_canastras>,
  "sem_canastra": true|false
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: 'image/jpeg', data: base64 } }
            ]
          }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 512 }
        })
      }
    );
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Erro na API Gemini (' + response.status + ')');
    }
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Resposta inválida da IA: ' + text.slice(0, 100));
    return JSON.parse(match[0]);
  }
};

// ─── Expose to window (for onclick attrs) ──
window.App = App;
window.Router = Router;

// ─── Tab button styles ──────────────────────
const style = document.createElement('style');
style.textContent = `
  .tab-btn {
    flex:1; padding:10px; background:none; border:none;
    color:var(--text-muted); font-family:'Outfit',sans-serif;
    font-size:.9rem; font-weight:600; cursor:pointer;
    border-bottom:3px solid transparent; transition:all .2s;
  }
  .tab-btn.active { color:var(--gold-light); border-bottom-color:var(--gold); }
  .hidden { display:none !important; }
`;
document.head.appendChild(style);

// ─── Init ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
