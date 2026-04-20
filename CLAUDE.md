# Buraco Master

Progressive Web App (PWA) para gerenciamento de partidas do jogo de cartas Buraco.

## Stack

- Frontend: Nuxt 3 (Vue 3, SPA mode — `ssr: false`)
- Backend: Firebase (Firestore + Authentication)
- PWA: Service Worker para funcionamento offline

## Estrutura

```
buraco-master/
├── app.vue                      # Componente raiz Nuxt
├── nuxt.config.ts               # Configuração Nuxt
├── .env                         # Credenciais Firebase (não commitar)
├── pages/
│   └── index.vue                # Página principal
├── plugins/
│   └── firebase.client.ts       # Inicialização Firebase (client-side)
├── composables/
│   └── useFirebase.ts           # Acesso ao auth e db
├── buraco-legacy.js             # Lógica original (975 linhas) — a migrar
├── index.html                   # HTML legado (substituído pelo Nuxt)
├── style.css                    # Estilos legados
├── manifest.json                # Config PWA
├── sw.js                        # Service Worker
├── icons/                       # Ícones do app
└── avatares/                    # 12 avatares de jogadores
```

## Firebase

- Auth: Email/Password + Google
- Firestore: `grupos/{uid}/participantes` e `grupos/{uid}/partidas`
- Credenciais em `.env` → expostas via `runtimeConfig.public`

## Composables

```ts
const { app, auth, db } = useFirebase()
```

## Executar

```bash
npm run dev      # dev server em localhost:3000
npm run build    # build de produção
npm run generate # gera site estático
npm run preview  # preview do build
```

## Notas

- `ssr: false` porque o app é 100% client-side (Firebase Auth não funciona no servidor)
- `buraco-legacy.js` contém toda a lógica do app original — migrar para composables e páginas Vue
- `app.js` foi renomeado para `buraco-legacy.js` para evitar conflito com o módulo virtual `/_nuxt/app.js` do Vite
