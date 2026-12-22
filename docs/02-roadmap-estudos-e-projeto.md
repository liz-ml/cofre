# Roadmap de Estudos & Construção — Cofre de Senhas Offline-First (Desktop + Mobile)

> **Como usar este roadmap:** Você **não precisa** estudar meses de teoria antes de escrever a primeira linha de código. Cada fase combina **exatamente o que estudar naquela etapa** com **o pedaço real do projeto que você vai construir**, garantindo aprendizado prático e progresso visível desde a semana 1.

```mermaid
flowchart TD
    F0["Fase 0: Setup & TypeScript Essencial"] --> F1["Fase 1: Motor Criptografico (Envelope Encryption)"]
    F1 --> F2["Fase 2: Programa Desktop (Electron + React + SQLite)"]
    F2 --> F3["Fase 3: Laboratorio OAuth 2.0 / OIDC (Go + Keycloak)"]
    F3 --> F4["Fase 4: App Mobile (React Native + Expo + SQLite)"]
    F4 --> F5["Fase 5: Polimento Open-Source & Publicacao"]
    F5 -.-> F6["Fase 6 (Futuro): Sincronizacao Zero-Knowledge"]
```

---

## Fase 0 — Setup do Ambiente & TypeScript Essencial
**Objetivo prático:** Ter o repositório estruturado em **Monorepo** e entender a base de TypeScript (fazendo paralelos com **Go**, que você já conhece!).

### O que estudar
- **TypeScript vindo do Go:**
  - Tipagem básica (`string`, `number`, `boolean`, `interface`, `type`, *union types* como `"pin" | "keyfile" | "biometric"`).
  - Diferença entre `struct` do Go e `interface`/`type` do TypeScript.
  - `async / await` e `Promise`.
  - Trabalhar com bytes em JS/TS: `Uint8Array`, `TextEncoder`, `TextDecoder` e Base64/Hex.
- **Ecossistema Node & Monorepo:**
  - `package.json`, `pnpm` e **pnpm workspaces**.
  - Testes unitários rápidos com **Vitest**.

### O que construir nesta fase
- [ ] Inicializar o repositório Git com estrutura de Monorepo (`packages/`, `apps/`, `services/`, `docs/`).
- [ ] Criar `packages/vault-crypto` com TypeScript + Vitest configurado.
- [ ] Rodar o primeiro teste automatizado (`pnpm test`) passando.

---

## Fase 1 — O Coração do Cofre: Criptografia Aplicada (`packages/vault-crypto`)
**Objetivo prático:** Construir **100% da lógica de segurança e do cofre sem tela nenhuma ainda**, validando tudo com testes unitários.

### O que estudar (palavras-chave exatas)
1. **Criptografia Simétrica Autenticada (AEAD):** `AES-256-GCM` e `XChaCha20-Poly1305`.
2. **Nonce / IV e Salt:** Geração aleatória segura (`crypto.getRandomValues`) e por que nunca reutilizar *nonce* com a mesma chave.
3. **KDF (*Key Derivation Function*):** `Argon2id` transformando PIN/senha em KEK resistente a força bruta.
4. **Envelope Encryption (DEK, KEK, Key Wrapping e Key Slots):** Baú + Chave Dourada + caixinhas independentes.
5. **Entropia de senhas:** Cálculo da força de senhas aleatórias.

### O que construir nesta fase
- [ ] `generateDEK()` — gerar a chave mestra aleatória (256 bits) do cofre.
- [ ] `encryptItem()` / `decryptItem()` — criptografar e descriptografar credenciais (com `id`, `revision`, `updatedAt`, `deletedAt`).
- [ ] **Key Slots (Envelopes):**
  - [ ] Slot de **PIN/Senha** (`@noble/hashes` com `Argon2id`).
  - [ ] Slot de **Pen Drive (*Keyfile*)** (gerar arquivo de 32 bytes aleatórios + abrir o slot usando esses bytes).
  - [ ] Slot do **Kit de Recuperação** (código legível formatado em blocos).
  - [ ] Adicionar, trocar e revogar um slot sem mexer nas senhas do cofre.
- [ ] **Gerador de senhas** configurável + cálculo de força/entropia.
- [ ] **Exportar/Importar** cofre inteiro criptografado.
- [ ] Suíte completa de testes unitários (incluindo testes negativos).

---

## Fase 2 — Programa Desktop Offline-First (`apps/desktop` com Electron + React + SQLite)
**Objetivo prático:** Construir o **programa real instalado no computador (Windows/Mac/Linux)** usando React apenas como camada visual interna do Electron, banco **SQLite nativo em disco** e integração direta com **Pen Drive USB**.

### O que estudar
- **React + TypeScript essencial (para as telas):** componentes, `props`, `useState`, `useEffect`, **Zustand** (estado em memória), **Tailwind CSS**.
- **Electron Seguro:** *Main Process* vs *Renderer Process*, `Preload Script`, `contextIsolation: true`, `nodeIntegration: false`, comunicação **IPC** (`ipcMain.handle` / `ipcRenderer.invoke`).
- **Armazenamento & Recursos Nativos:** SQLite nativo (`better-sqlite3`), detecção de unidade USB / leitura do *Keyfile*, cofre seguro do SO (`safeStorage`), limpeza de clipboard (`clipboard`).

### O que construir nesta fase
- [ ] `apps/desktop` (Electron + Vite + React + TypeScript) importando `packages/vault-crypto`.
- [ ] Banco **SQLite** local salvando os *Key Slots* e as credenciais criptografadas.
- [ ] Fluxo de **Primeiro Acesso** + **Kit de Recuperação** (QR Code + salvar/imprimir PDF).
- [ ] Tela de **Desbloqueio** (PIN/Senha, Pen Drive ou Biometria/cofre do SO).
- [ ] **Tela Principal do Cofre** (CRUD, busca, histórico, revelar, copiar com limpeza automática).
- [ ] **Gerador de Senhas** e **Configurações** (baixar *Keyfile* no pen drive, backup criptografado, auto-lock).
- [ ] Gerar instalador (`.exe` / `.dmg` / `.AppImage`) com `electron-builder`.

---

## Fase 3 — Laboratório Corporativo de OAuth 2.0 / OIDC em Go (`services/auth-api`)
**Objetivo prático:** Usar **Go** para construir um backend corporativo real com **Keycloak + OAuth 2.0/OIDC + PostgreSQL**, integrado ao app Desktop pelo padrão oficial de apps nativos (**RFC 8252**).

### O que estudar
- **OAuth 2.0 vs OIDC**, fluxo **Authorization Code + PKCE para apps nativos (RFC 8252)**, **JWT** (*Access/ID/Refresh Token*), validação por **JWKS**.
- **Docker Compose** (Keycloak + PostgreSQL) e middleware JWT em **Go**.

### O que construir nesta fase
- [ ] `docker-compose.yml` subindo **Keycloak** + **PostgreSQL**.
- [ ] Configurar *Realm* e *Client* (PKCE) no Keycloak.
- [ ] Criar `services/auth-api` em **Go** validando JWT via JWKS e persistindo perfil/dispositivos no PostgreSQL.
- [ ] Botão opcional **"Entrar com Conta Corporativa (OAuth)"** em `apps/desktop`.
- [ ] Provar que desligar o Docker/internet não afeta o desbloqueio offline do cofre.

---

## Fase 4 — Aplicativo Mobile (`apps/mobile` com React Native + Expo + SQLite)
**Objetivo prático:** Levar o cofre para Android/iOS reutilizando o mesmo `@vault/crypto` da Fase 1.

### O que estudar
- **React Native (Expo)** e **Expo Router**.
- `expo-local-authentication` (Face ID / Biometria Android), `expo-secure-store` (Secure Enclave / Keystore), `expo-sqlite`, `expo-document-picker` (Pen Drive via USB-C OTG), `expo-clipboard`.

### O que construir nesta fase
- [ ] `apps/mobile` integrado ao `@vault/crypto` com banco **SQLite** local.
- [ ] Desbloqueio por PIN, Face ID/Biometria e Pen Drive via USB-C.
- [ ] Telas do cofre, gerador de senhas e **Importar/Exportar Backup Criptografado** entre Desktop e celular.

---

## Fase 5 — Polimento Open-Source & Publicação no GitHub
- `README.md` completo com prints/GIFs do Desktop e Mobile e diagramas.
- `SECURITY.md` com Modelo de Ameaças (*Threat Model*).
- **GitHub Actions (CI)** rodando testes de TypeScript e Go automaticamente.
- Release `v1.0.0` com instalador Desktop + divulgação técnica.

---

## Fase 6 (Futura / Em Aberto) — Sincronização Zero-Knowledge
- Evoluir `services/auth-api` em **Go** para sincronização incremental (*delta sync*) de *blobs* criptografados entre Desktop e Mobile.
- *(Opcional avançado)*: Reescrever `packages/vault-crypto` em Rust como estudo comparativo.
