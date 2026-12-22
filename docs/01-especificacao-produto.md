# Especificação de Produto — Cofre de Senhas Offline-First (Open-Source)

> **Versão 1.2 (Desktop + Mobile, sem versão Web)** — Documento vivo contendo o **Business Problem**, a **Arquitetura e Stack definitivas** (Programa Desktop + App Mobile em Monorepo TypeScript com SQLite local + Backend em Go com OAuth 2.0/OIDC), os **Requisitos Funcionais (RF)** e as **Regras de Negócio (RN)** do MVP.

---

## 1. Visão Geral

Uma plataforma **open-source** de gerenciamento de senhas construída como **aplicativo instalado**, disponível como **Programa Desktop (Windows, macOS e Linux)** e **Aplicativo Mobile (Android e iOS)** — sem depender de navegador — projetada desde o início para funcionar **100% sem internet (Offline-First)** com segurança **Zero-Knowledge** (apenas a dona do cofre consegue ler os dados).

O diferencial da plataforma é oferecer **múltiplos métodos independentes de desbloqueio** — PIN/Senha Mestra, Reconhecimento Facial/Biometria do aparelho e **Pen Drive comum com arquivo-chave (*Keyfile*)** — somado a um módulo prático de **OAuth 2.0 / OIDC** em **Go + Keycloak** para autenticação de identidade online e aprendizado real de arquitetura corporativa.

---

## 2. Business Problem (Problema de Negócio)

### 2.1 Contexto e Dores
1. **Dependência excessiva de nuvem, navegador e internet:** Muitos gerenciadores modernos dependem de contas proprietárias na nuvem ou de sessões no navegador, gerando atritos quando o usuário precisa autenticar-se ou operar plenamente sem conexão.
2. **Pouca flexibilidade de autenticação física acessível:** Soluções com autenticação física costumam exigir chaves de segurança caras (como YubiKeys). Pessoas comuns já possuem pen drives simples em casa, mas quase não existem aplicativos Desktop + Mobile modernos que ofereçam uso prático de arquivo-chave em pen drive comum com boa experiência de uso.
3. **Falta de transparência e autonomia:** Em serviços fechados, o usuário precisa "confiar" em como suas senhas são protegidas. Um projeto open-source auditável resolve a confiança para uso pessoal e serve como referência para a comunidade.
4. **Objetivo de carreira, aprendizado e portfólio técnico:** Construir um sistema real combinando tecnologias altamente demandadas no mercado (**TypeScript, React, Electron, React Native, SQLite, Go, PostgreSQL, Docker, OAuth 2.0/OIDC com Keycloak**) e conceitos sólidos de **Criptografia Aplicada** e **Offline-First**.

### 2.2 Proposta de Valor
Entregar um cofre de senhas pessoal, gratuito e de código aberto que:
- Rode como **programa instalado no computador** e **app no celular**, funcionando **100% sem internet**;
- Permita escolher livremente como desbloquear (PIN/Senha, Rosto/Biometria ou Pen Drive comum);
- Proteja contra perda de acesso por meio de um **Kit de Recuperação**;
- Separe claramente **identidade online (OAuth 2.0/OIDC)** de **chave criptográfica local (Zero-Knowledge)**, servindo como referência arquitetural limpa para o portfólio e a comunidade.

### 2.3 Critérios de Sucesso (MVP)
- Uso real no dia a dia (**Desktop e Mobile**) mesmo em modo avião.
- Capacidade de criar, editar, buscar, gerar senhas, fazer backup criptografado e recuperar o cofre sem depender de servidor externo.
- Fluxo funcional de **OAuth 2.0 / OIDC (Authorization Code + PKCE para apps nativos — RFC 8252)** rodando localmente com **Go + Keycloak**.
- Repositório open-source bem documentado (arquitetura, modelo de ameaças, guia de setup e testes automatizados) pronto para divulgação.

---

## 3. Escopo do MVP vs. Evoluções Futuras

| Categoria | Entra no MVP (v1) | Fica para Fases Futuras / Fora de Escopo |
| :--- | :--- | :--- |
| **Plataformas** | **Programa Desktop (Electron: Windows/macOS/Linux)** e **App Mobile (React Native/Expo: Android/iOS)** | Versão Web/navegador (PWA) *(descartada)*, extensão de navegador |
| **Cofre** | Cadastro, edição, busca, organização por tags/categorias, histórico por item e exclusão de logins/senhas | Cartões, documentos/anexos, códigos 2FA (TOTP), Passkeys |
| **Desbloqueio (1 por vez)** | PIN/Senha Mestra, Reconhecimento Facial/Biometria do aparelho e **Pen Drive comum (*Keyfile*)** | Reconhecimento de voz *(descartado)*, Chaves FIDO2/YubiKey *(fora do MVP)*, MFA combinando 2+ fatores simultâneos |
| **Identidade / Laboratório Corporativo** | Módulo **OAuth 2.0 / OIDC** opcional com **Go + Keycloak (Docker)** para sessão/perfil online | SSO Corporativo completo (SAML, SCIM, gestão de times) |
| **Utilidades** | **Gerador de senhas fortes**, **Kit de Recuperação** (código + QR/PDF) e **Backup local criptografado** (exportar/importar entre PC e celular) | Preenchimento automático nativo (Autofill Android/iOS) |
| **Sincronização / Nuvem** | Banco **SQLite 100% local** preparado com metadados de versionamento por item (`UUID`, `revision`, `updated_at`) | **Decisão em aberto (Fase 2):** sincronização automática via servidor Go Zero-Knowledge, self-hosted ou WebDAV/Google Drive |

---

## 4. Arquitetura e Conceitos Fundamentais

### 4.1 Padrão de Criptografia: *Envelope Encryption* (DEK / KEK / Key Slots)
Para permitir desbloquear o mesmo cofre com **qualquer um dos métodos independentemente** (PIN, Rosto **ou** Pen Drive) sem precisar recriptografar todas as senhas ao trocar um método, o sistema usa **Envelope Encryption** (*Criptografia por Envelope*):

- **DEK (*Data Encryption Key* — a "Chave Dourada"):** Uma única chave aleatória forte (256 bits) que tranca o conteúdo de todas as senhas do cofre.
- **KEK (*Key Encryption Key* — a fechadura de cada "caixinha"):** Chave derivada de cada método de desbloqueio (ex.: PIN via `Argon2id`, arquivo *Keyfile* do pen drive, ou código do Kit de Recuperação).
- **Key Wrapping / Key Slots (*Envelopes / Caixinhas*):** Uma cópia da DEK é criptografada ("encapsulada") separadamente por cada KEK ativa, gerando slots independentes:
  - **Slot 1 (PIN/Senha):** abre com a KEK derivada da senha/PIN via `Argon2id`.
  - **Slot 2 (Biometria/Facial):** a chave do slot fica protegida no cofre seguro do sistema operacional (*Secure Enclave* no iOS, *Android Keystore*, *Windows Hello / Credential Manager* ou *macOS Keychain*) e só é liberada após verificação facial/biométrica.
  - **Slot 3 (Pen Drive):** abre usando o arquivo-chave (*Keyfile*) salvo no pen drive comum.
  - **Slot 4 (Kit de Recuperação):** abre com o código de emergência guardado fora do aparelho.

### 4.2 Separação entre OAuth 2.0 / OIDC (Online) e Cofre (Offline Zero-Knowledge)

**Regra inegociável:** OAuth 2.0 / OIDC (via Go + Keycloak) autentica **apenas a identidade/sessão online**. Ele **nunca** recebe nem armazena a DEK, o PIN ou o *Keyfile*, e **nunca** pode bloquear o acesso offline ao cofre.

```mermaid
flowchart LR
    subgraph Online["Camada 1: Identidade Online (Opcional - OAuth 2.0 / OIDC)"]
        User["Usuaria"] -->|"Authorization Code + PKCE (RFC 8252)"| KC["Keycloak (Docker)"]
        KC -->|"Access / ID Token (JWT)"| GoAPI["Backend Go (auth-api)"]
        GoAPI -->|"Valida JWT via JWKS"| PG["PostgreSQL"]
    end

    subgraph Offline["Camada 2: Cofre Local nos Apps (100% Offline - Zero-Knowledge)"]
        direction TB
        M1["Slot 1: PIN / Senha (Argon2id)"] --> DEK["Libera DEK (Chave Dourada)"]
        M2["Slot 2: Face / Biometria (Chip Seguro)"] --> DEK
        M3["Slot 3: Pen Drive Comum (Keyfile)"] --> DEK
        M4["Slot 4: Kit de Recuperacao"] --> DEK
        DEK -->|"Descriptografa (AES-256-GCM / XChaCha20)"| DB["SQLite Local Criptografado (Desktop e Mobile)"]
    end

    GoAPI -.->|"Fase 2 (Futuro): Sync apenas de blobs ja trancados"| DB
```

---

## 5. Stack Tecnológica Fechada (Foco em Mercado + Aprendizado)

| Camada / Pacote | Tecnologia Fechada | Papel no Projeto |
| :--- | :--- | :--- |
| **Organização do Código** | **Monorepo (`pnpm workspaces`)** | Centraliza o motor criptográfico, o programa Desktop, o app Mobile e o backend no mesmo repositório. |
| **Motor de Segurança (`packages/vault-crypto`)** | **TypeScript** + `@noble/hashes` (`Argon2id`) + `@noble/ciphers` (`XChaCha20-Poly1305` / `AES-256-GCM`) + **Vitest** | Implementação única, isolada e 100% testada de DEK/KEK, *Key Slots*, *Keyfile*, Gerador de Senhas e Kit de Recuperação. |
| **Programa Desktop (`apps/desktop`)** | **Electron + React + TypeScript + Vite** (React usado apenas como tela interna do programa) + **SQLite nativo** (`better-sqlite3`) | Programa instalável para Windows/macOS/Linux com banco SQLite em disco, acesso nativo a pen drive USB, proteção via cofre seguro do SO (`safeStorage`) e limpeza nativa da área de transferência. |
| **App Mobile (`apps/mobile`)** | **React Native (Expo) + TypeScript** + `expo-sqlite` + `expo-local-authentication` + `expo-secure-store` + `expo-document-picker` | App Android e iOS reutilizando `@vault/crypto`, com Face ID / biometria nativa, armazenamento seguro no chip do aparelho, SQLite local e leitura de pen drive via USB-C (OTG). |
| **Backend & Laboratório OAuth (`services/auth-api`)** | **Go + PostgreSQL + Docker Compose + Keycloak** | API REST em Go com validação de tokens **OAuth 2.0 / OIDC (PKCE + JWT + JWKS)** integrada ao Keycloak local, preparada para evoluir para servidor de sincronização Zero-Knowledge na Fase 2. |

---

## 6. Requisitos Funcionais (RF)

### Módulo A — Inicialização, Autenticação e Desbloqueio
- **RF01 — Criação de Cofre Local:** O sistema deve permitir criar um novo cofre diretamente no aplicativo (Desktop ou Mobile), salvo em SQLite local, sem exigir conexão com a internet nem conta online.
- **RF02 — Desbloqueio por PIN ou Senha Mestra:** O sistema deve permitir configurar e desbloquear o cofre usando um PIN numérico forte ou Senha Mestra alfanumérica.
- **RF03 — Desbloqueio por Reconhecimento Facial / Biometria:** Em dispositivos compatíveis (Face ID, Biometria Android, Windows Hello / Touch ID no Desktop), o sistema deve permitir ativar e usar biometria para desbloquear o cofre offline.
- **RF04 — Desbloqueio por Pen Drive Comum (*Keyfile*):** O sistema deve permitir gerar um arquivo-chave criptográfico para salvar em um pen drive comum e selecioná-lo localmente (no Desktop com detecção facilitada de unidade USB / seletor nativo; no Mobile via USB-C OTG / seletor de arquivos) para desbloquear o cofre.
- **RF05 — Gestão de Métodos de Desbloqueio (Key Slots):** Com o cofre desbloqueado, a usuária deve poder ativar, desativar ou rotacionar (trocar) qualquer método de desbloqueio individualmente (PIN/Senha, Biometria ou Pen Drive).
- **RF06 — Bloqueio Manual e Automático:** O sistema deve permitir bloquear o cofre manualmente com 1 clique e bloqueá-lo automaticamente após um tempo configurável de inatividade (ou ao minimizar/suspender o sistema).
- **RF07 — Autenticação OAuth 2.0 / OIDC (Módulo Online Opcional):** O sistema deve oferecer um fluxo opcional de login via OAuth 2.0 (**Authorization Code + PKCE** para apps nativos) integrado ao **Keycloak + API em Go**, exibindo a sessão/perfil autenticado quando online, sem interferir no funcionamento offline do cofre.

### Módulo B — Gerenciamento de Senhas
- **RF08 — CRUD de Credenciais:** O sistema deve permitir criar, visualizar, editar e excluir registros contendo: título, URL/app, usuário/e-mail, senha, categoria/tags e observações.
- **RF09 — Busca e Filtro Offline:** O sistema deve permitir pesquisar credenciais por título, usuário, URL ou tag instantaneamente, sem internet.
- **RF10 — Visualização Protegida e Cópia Rápida:** As senhas devem permanecer ocultas (`••••••••`) por padrão, com opção de revelar temporariamente e botão de copiar para a área de transferência.
- **RF11 — Histórico de Alteração de Senha (por item):** Ao alterar a senha de uma credencial, o sistema deve salvar a senha anterior no histórico criptografado daquele item.

### Módulo C — Gerador de Senhas
- **RF12 — Geração Configurável de Senhas:** O sistema deve gerar senhas criptograficamente aleatórias (CSPRNG), permitindo configurar comprimento (8 a 64 caracteres) e tipos de caracteres (maiúsculas, minúsculas, números, símbolos e opção de excluir ambíguos como `0/O` e `1/l`).
- **RF13 — Indicador de Força:** O sistema deve exibir uma avaliação visual da força (entropia estimada) da senha gerada ou digitada.
- **RF14 — Uso Integrado:** O gerador deve funcionar tanto como ferramenta avulsa quanto integrado ao formulário de criação/edição de credenciais.

### Módulo D — Kit de Recuperação e Backup Local
- **RF15 — Geração do Kit de Recuperação:** Ao criar o cofre (ou sob demanda), o sistema deve gerar um **Kit de Recuperação** (código legível formatado + QR Code + opção de imprimir/salvar PDF) capaz de recuperar o acesso ao cofre.
- **RF16 — Recuperação de Acesso Offline:** O sistema deve oferecer o fluxo "Recuperar Cofre" offline usando o código/QR do Kit de Recuperação, permitindo cadastrar novos métodos de desbloqueio sem perda de dados.
- **RF17 — Exportação e Importação de Backup Criptografado:** O sistema deve permitir exportar todo o cofre em um arquivo local criptografado e importá-lo em outro dispositivo (ex.: transferir o cofre do PC para o celular enquanto a sincronização automática não entra na Fase 2).

---

## 7. Regras de Negócio (RN)

- **RN01 — Zero-Knowledge Estrito:** Nenhuma credencial, PIN/Senha Mestra, DEK, arquivo *Keyfile* ou código do Kit de Recuperação pode ser salvo em texto claro em disco, exibido em logs ou enviado para qualquer servidor.
- **RN02 — Criptografia no Cliente com Primitivas Auditadas:** Toda criptografia ocorre localmente usando bibliotecas auditadas (`Argon2id` para KDF; `AES-256-GCM` ou `XChaCha20-Poly1305` para cifragem autenticada com *nonce* único por operação). Nunca implementar algoritmos criptográficos caseiros.
- **RN03 — Independência de Slots (Envelope Encryption):** Ativar, alterar ou revogar um método de desbloqueio modifica apenas o respectivo *Key Slot* (envelope da DEK), sem precisar recriptografar as credenciais do cofre.
- **RN04 — Limpeza de Memória e Área de Transferência:** Ao copiar uma senha, o sistema deve limpar a área de transferência automaticamente após um tempo configurável (padrão: 30 segundos). Ao bloquear o cofre, a DEK e os dados descriptografados devem ser limpos da memória ativa imediatamente.
- **RN05 — Proteção contra Força Bruta Local (PIN/Senha):** Após tentativas consecutivas falhas (padrão: 5 erros), aplicar atraso progressivo (*backoff*: ex.: 30s, 2min, 5min) antes de novas tentativas.
- **RN06 — Regras do Pen Drive (*Keyfile*):**
  1. O *Keyfile* gerado pelo sistema deve ter no mínimo 256 bits (32 bytes) de entropia criptográfica aleatória.
  2. O sistema **nunca** deve copiar ou salvar o *Keyfile* no armazenamento interno do dispositivo/app — ele é lido apenas em memória durante o desbloqueio e descartado em seguida.
  3. Enquanto o modo "1 método por vez" estiver ativo, exibir alerta educativo claro informando que **quem tiver acesso físico ao pen drive poderá abrir o cofre**, recomendando guarda segura.
- **RN07 — Regras de Biometria / Reconhecimento Facial:** A biometria é vinculada ao dispositivo atual (via chip/cofre seguro do SO) e **não pode ser o único método ativo sem um Kit de Recuperação confirmado**, evitando perda definitiva caso o aparelho estrague ou seja trocado.
- **RN08 — Separação Estrita do OAuth 2.0 / OIDC:**
  1. Tokens OAuth (Access/ID Token JWT) servem apenas para identidade/sessão online na API Go e **nunca** podem ser usados como KEK ou DEK do cofre.
  2. A ausência de internet ou indisponibilidade do Keycloak/API Go **nunca** pode impedir o desbloqueio e uso completo do cofre offline.
- **RN09 — Confirmação Obrigatória do Kit de Recuperação:** O código do Kit de Recuperação é exibido apenas na criação/regeneração, exigindo confirmação explícita da usuária de que o guardou em local seguro. Gerar um novo Kit invalida o anterior (substitui o Slot 4).
- **RN10 — Garantia de Fallback Mínimo:** O sistema não pode permitir desativar o último método de desbloqueio ativo do cofre.
- **RN11 — Versionamento Preparado para Sincronização (Fase 2):** Cada credencial salva no SQLite deve possuir `id` (`UUID`), `updatedAt`, `revision` e `deletedAt` (*soft delete*), permitindo adicionar *delta sync* na Fase 2 sem reescrever o banco local.
- **RN12 — Segurança do App Desktop (Electron) e Transparência Open-Source:** O Electron deve operar com `contextIsolation: true` e `nodeIntegration: false`, expondo apenas canais IPC mínimos e validados via `preload`. O projeto não deve conter telemetria oculta e toda a arquitetura criptográfica deve ser documentada no repositório.

---

## 8. Decisões Restantes (Abertas para Definir ao Iniciar)

1. **Nome do projeto** e **Licença Open-Source** (`MIT`, `Apache-2.0` ou `GPLv3`).
2. **Estratégia de Sincronização (Fase 2):** Servidor Go próprio Zero-Knowledge (Docker self-hosted), WebDAV ou nuvem pessoal.
