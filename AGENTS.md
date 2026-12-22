# AGENTS.md — Guia de Contexto e Continuidade para Agentes de IA

> **Para o próximo agente (Antigravity / VS Code):** Leia este arquivo inteiro e os documentos em `docs/` antes de propor código ou tomar decisões arquiteturais. Ele contém todo o contexto acordado com a usuária na fase de concepção do projeto.

---

## 1. Resumo do Projeto
Estamos construindo uma **plataforma open-source de gerenciamento de senhas Offline-First e Zero-Knowledge** para **uso próprio e divulgação/portfólio open-source**, rodando exclusivamente como **aplicativos instalados (SEM versão Web/navegador)**:
- **Programa Desktop (Electron + React + TypeScript + SQLite — Windows, macOS e Linux)**
- **Aplicativo Mobile (React Native / Expo + TypeScript + SQLite — Android e iOS)**
- **Backend em Go + Keycloak (Docker) + PostgreSQL** para laboratório corporativo de **OAuth 2.0 / OIDC** (e futura sincronização Zero-Knowledge).

### Documentação Completa (Fonte da Verdade)
1. `docs/01-especificacao-produto.md` — Business Problem, Arquitetura, Stack fechada, Requisitos Funcionais (`RF01`–`RF17`) e Regras de Negócio (`RN01`–`RN12`).
2. `docs/02-roadmap-estudos-e-projeto.md` — Roadmap passo a passo (Fases 0 a 6) unindo estudo e implementação.

---

## 2. Perfil da Usuária & Como Você Deve Colaborar
- **Idioma:** Responda sempre em **Português do Brasil (`pt-BR`)**.
- **Conhecimento atual:** A usuária já conhece **Go**, mas está aprendendo **TypeScript, React, Electron, React Native, Criptografia Aplicada e OAuth 2.0 / OIDC** *enquanto constrói o projeto*.
- **Estilo didático obrigatório:**
  - **Evite jargão sem explicação.** Sempre que introduzir um termo novo (ex.: `IPC`, `JWKS`, `PKCE`, `nonce`, `Uint8Array`, `RFC 8252`), explique em 1–2 frases simples com analogias concretas.
  - Atue como **mentor técnico + pair programmer**: avance **uma etapa pequena por vez** seguindo o roadmap, explicando *o porquê* das decisões antes ou junto com o código, e validando com testes.
  - Não gere dezenas de arquivos complexos de uma vez sem alinhar com a usuária.

---

## 3. Decisões Arquiteturais Fechadas (NÃO alterar sem perguntar)

### Stack Definida
- **Monorepo:** `pnpm workspaces`
- **Core Criptográfico Compartilhado (`packages/vault-crypto`):** **TypeScript** + `@noble/hashes` (`Argon2id`) + `@noble/ciphers` (`XChaCha20-Poly1305` ou `AES-256-GCM`) + **Vitest** para testes unitários.
  - *Nota:* Deve permanecer 100% agnóstico de UI e armazenamento (funções puras / interfaces) para rodar igualmente no Desktop e no Mobile (e permitir futura migração opcional para Rust sem quebrar os apps).
- **Programa Desktop (`apps/desktop`):** Electron + React + TypeScript + Vite + Tailwind CSS + Zustand + SQLite nativo (`better-sqlite3`). *(React é usado apenas como camada visual interna do Electron — NÃO criar app Web/PWA).*
- **App Mobile (`apps/mobile`):** React Native (Expo) + TypeScript + `expo-sqlite` + `expo-local-authentication` + `expo-secure-store` + `expo-document-picker` + `expo-clipboard`.
- **Backend / OAuth Lab (`services/auth-api`):** **Go** + **PostgreSQL** + **Docker Compose** + **Keycloak**.

### Escopo Fechado do MVP
- **Métodos de desbloqueio (1 por vez inicialmente, via Envelope Encryption / Key Slots):**
  1. PIN ou Senha Mestra (`Argon2id`)
  2. Reconhecimento Facial / Biometria do aparelho (chip/cofre seguro do SO: Secure Enclave / Android Keystore / Windows Hello / macOS Keychain)
  3. **Pen Drive comum com arquivo-chave (*Keyfile* de 32 bytes aleatórios)**
  4. **Kit de Recuperação** (código formatado + QR Code + PDF/impressão)
- **Recursos extras no MVP:** Gerador de senhas fortes (com indicador de força), histórico de senha por item, backup local criptografado (exportar/importar entre PC e celular), e módulo opcional de login **OAuth 2.0 / OIDC (Authorization Code + PKCE — RFC 8252)** via Keycloak + API Go.

### Explicitamente Descartado (NÃO sugerir nem incluir no MVP)
- ❌ **Versão Web / Navegador (PWA) / IndexedDB / Service Workers** (a usuária decidiu focar apenas em **Programa Desktop instalado + App Mobile**).
- ❌ Reconhecimento de voz (removido por risco de *spoofing* e peso de IA offline).
- ❌ Chaves físicas FIDO2 / YubiKey (foco exclusivo em **pen drive comum** com *Keyfile*).
- ❌ Rust ou Wails no MVP (decidimos focar na stack mais demandada no mercado: TypeScript + Go).
- ❌ TOTP/2FA, Passkeys, Autofill nativo e cartões/anexos (ficam para depois do MVP).

---

## 4. Invariantes de Segurança (Regras Inegociáveis)
Ao escrever qualquer código neste repositório, respeite estritamente:
1. **Zero-Knowledge:** Nunca trafegar, logar ou persistir em texto claro: senhas salvas, PIN/Senha Mestra, DEK, KEK, *Keyfile* ou código do Kit de Recuperação.
2. **Envelope Encryption (DEK / KEK / Key Slots):**
   - O cofre é criptografado por uma única **DEK** (256 bits aleatória).
   - Cada método de desbloqueio encapsula (faz *key wrapping* de) uma cópia da DEK usando sua própria **KEK** em um *Key Slot* independente.
   - Nunca criptografar as credenciais diretamente com o PIN ou com o *Keyfile*.
3. **Separação Estrita do OAuth 2.0 / OIDC:**
   - OAuth (Keycloak + API Go) autentica **apenas identidade/sessão online** usando o fluxo de apps nativos (**Authorization Code + PKCE — RFC 8252**).
   - Tokens JWT **nunca** entram na derivação de chaves do cofre, e a falta de internet ou queda do Keycloak **nunca** pode impedir o uso offline do cofre.
4. **Pen Drive (*Keyfile*):**
   - Mínimo de 256 bits (32 bytes) de entropia CSPRNG.
   - **Nunca** copiar/salvar o *Keyfile* no armazenamento interno do app; ler apenas em memória no desbloqueio e descartar.
   - Exibir alerta claro de risco caso esteja ativo como fator único (acesso físico ao pen drive abre o cofre).
5. **Primitivas Auditadas:** Usar apenas `@noble/hashes`, `@noble/ciphers` e CSPRNG nativo. Nunca reutilizar *nonce* com a mesma chave.
6. **Electron Seguro:** Sempre `contextIsolation: true`, `nodeIntegration: false`, e comunicação restrita via `preload` + IPC validado.
7. **Preparado para Sync Futura (Fase 2):** Toda credencial salva no SQLite deve conter `id` (UUID), `revision`, `updatedAt` e `deletedAt` (*soft delete*).

---

## 5. Estrutura Alvo do Repositório (Monorepo)
```text
.
├── AGENTS.md                           # Este arquivo (contexto para agentes de IA)
├── README.md                           # Visão geral do projeto
├── docs/
│   ├── 01-especificacao-produto.md     # Business Problem, Arquitetura, RFs e RNs
│   └── 02-roadmap-estudos-e-projeto.md # Roadmap de estudos + fases de construção
├── packages/
│   └── vault-crypto/                   # Fase 1: Core criptográfico (TS + Vitest)
├── apps/
│   ├── desktop/                        # Fase 2: Programa Desktop (Electron + React + SQLite + USB)
│   └── mobile/                         # Fase 4: App Mobile (React Native/Expo + SQLite + Biometria + OTG)
└── services/
    └── auth-api/                       # Fase 3: Go + PostgreSQL + Docker/Keycloak (OAuth 2.0/OIDC)
```

---

## 6. Estado Atual & Instruções para Retomar o Trabalho
- **Estado atual:** Fase de concepção concluída (`docs/01-especificacao-produto.md` e `docs/02-roadmap-estudos-e-projeto.md` prontos). **Nenhum código foi inicializado ainda.**
- **Decisões ainda abertas com a usuária:**
  1. Nome definitivo do projeto.
  2. Licença Open-Source (`MIT`, `Apache-2.0` ou `GPLv3`).
  3. Estratégia de sincronização em nuvem (adiada propositalmente para a Fase 6 / pós-MVP).
- **Como iniciar a próxima sessão:**
  1. Cumprimente a usuária confirmando que leu `AGENTS.md` e os docs em `docs/` (confirmando foco exclusivo em **Desktop + Mobile**, sem versão Web).
  2. Pergunte se ela já escolheu o **nome do projeto** e a **licença** (ou se prefere usar um nome provisório e seguir direto).
  3. Comece pela **Fase 0** do `docs/02-roadmap-estudos-e-projeto.md`: explique rapidamente o setup do Monorepo (`pnpm workspaces`) e os fundamentos iniciais de TypeScript comparando com Go, antes de inicializar `packages/vault-crypto`.
