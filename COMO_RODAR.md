# Como rodar o painel no seu computador

Este projeto é full-stack (React + servidor Node + banco MySQL) e usa login
via um serviço de OAuth externo que não temos acesso fora da plataforma
original. Para você conseguir abrir e mexer no site normalmente no seu
navegador, preparei um caminho de "login de demonstração" que não depende
desse serviço externo — só funciona no seu ambiente local, com dados de
exemplo.

## Pré-requisitos

- Node.js 20 ou mais recente
- Docker (mais simples) OU um MySQL/MariaDB já instalado na sua máquina

## Passo a passo

### 1. Instalar as dependências

```bash
npm install --legacy-peer-deps
```

(a flag `--legacy-peer-deps` é necessária por um conflito de versão entre
`vite` e um plugin — não é um problema do seu ambiente)

### 2. Subir o banco de dados

Com Docker instalado, na raiz do projeto:

```bash
docker compose up -d
```

Isso sobe um MySQL local na porta 3306, já com o banco `painel` e o usuário
`painel` criados (veja `docker-compose.yml`).

Se você **não usa Docker**, crie manualmente um banco MySQL/MariaDB e ajuste
a variável `DATABASE_URL` no arquivo `.env` (veja o próximo passo).

### 3. Configurar o `.env`

O arquivo `.env` já vem pronto na raiz do projeto (copiado de
`.env.example`), configurado para conversar com o banco do `docker-compose.yml`.
Se você mudou usuário/senha/porta do banco, ajuste `DATABASE_URL` de acordo.

### 4. Criar as tabelas no banco

```bash
npx drizzle-kit push
```

> Nota: o projeto tem um `npm run db:push` que tenta usar `drizzle-kit migrate`,
> mas a migration inicial (`drizzle/0000_solid_salo.sql`) está faltando no
> histórico do repositório. Por isso use `drizzle-kit push` diretamente — ele
> sincroniza o schema sem depender do arquivo de migração ausente. Vale a pena
> investigar/gerar essa migration inicial depois, para não depender do `push`
> em produção.

### 5. Popular com dados de exemplo

```bash
node scripts/seed.mjs
```

Isso cria um usuário "gestor" de demonstração, dois vendedores, clientes,
produtos, materiais, ordens de serviço em vários estágios do Kanban, metas
etc. — o suficiente para o painel não aparecer vazio.

### 6. Subir o site

```bash
npm run dev
```

O terminal vai mostrar algo como `Server running on http://localhost:5001/`.
Abra esse endereço no navegador — você vai cair na tela de login, que não
vai funcionar sozinha (porque depende do OAuth externo). Siga o próximo
passo para entrar.

### 7. Fazer login de demonstração

Em outro terminal (deixe o `npm run dev` rodando):

```bash
node scripts/gen-dev-token.mjs
```

O script imprime um token e uma linha pronta para colar. Com o site aberto
no navegador:

1. Abra o Console do navegador (tecla `F12`, aba "Console")
2. Cole a linha que o script imprimiu (algo como
   `document.cookie = "app_session_id=...; path=/; max-age=31536000"; location.reload();`)
3. Aperte Enter

A página recarrega já autenticada como o usuário "gestor" de demonstração,
e você pode navegar e mexer em todas as telas normalmente: Ordens de
Serviço, Kanban de Produção, Expedição, Comercial, Materiais, Administração
etc.

## Testes e checagem de tipos (opcional)

```bash
npm run check   # checagem de tipos TypeScript
npm test        # roda a suíte de testes automatizados
```

## Encerrar

```bash
docker compose down   # para o banco de dados
```
