# SeuChecklist: Sistema Web de Gerenciamento de Tarefas e Produtividade

## Integrantes: Camila Thaís Silva Medeiros, Demilly Lohany Gonçalves de Medeiros e Filipe Silva Souza Marcelino

## Descrição:
O sistema consiste em uma aplicação web para gerenciamento de tarefas e produtividade, desenvolvida com o objetivo de auxiliar os usuários na organização de suas atividades diárias. A plataforma permite o cadastro e acompanhamento de tarefas, controle de status, priorização por prazo e utilização de técnicas de foco, como o método Pomodoro, visando melhorar a produtividade e o gerenciamento do tempo.

## Tecnologias Utilizadas:
- Frontend: Next.js
- Backend: FastAPI (Python)
- ORM(Mapeamento Objeto-Relacional): SQLModel
- Banco de Dados: SQLite

## Funcionalidades Principais
- Cadastro e autenticação de usuários com JWT
- Gerenciamento completo de tarefas (CRUD)
- Controle automático de status das tarefas (a fazer, atrasada e concluída)
- Priorização de tarefas com base na data prevista
- Temporizador Pomodoro para foco nas atividades
- Relatório semanal de desempenho do usuário

##

## 1. Criar e ativar o ambiente virtual (dentro de /backend):
# python -m venv .venv
# Windows (PowerShell): .\.venv\Scripts\Activate.ps1
# Windows (CMD): .venv\Scripts\activate.bat
# Linux/macOS: source .venv/bin/activate

## 2. Comando para gerar uma chave aleatória (se ainda não tiver o .env):
# python -c "import secrets; print(secrets.token_hex(32))"

## 3. Copie a chave para o arquivo .env (na raiz \SeuChecklist) e atribua a chave: SECRET_KEY=chave

## 4. Instalar as dependências (dentro de /backend, com o .venv ativado):
# python -m pip install -r requirements.txt
# (Para testes também: python -m pip install -r requirements-dev.txt)

## 5. Criar/atualizar as tabelas (voltar para a raiz \SeuChecklist, mantendo o .venv ativado):
# cd ..
# python -m alembic upgrade head

## 6. Rodar o backend (voltar para /backend):
# cd backend
# python -m uvicorn app:app --reload
# Documentação da API: http://localhost:8000/docs

## 7. Subir o frontend (em outro terminal, dentro de /frontend2):
# npm install
# npm run dev

## 8. Link pro navegador: http://localhost:3000

