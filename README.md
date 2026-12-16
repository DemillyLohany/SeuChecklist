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

## 1. comando para gerar uma chave aleatória: python -c "import secrets; print(secrets.token_hex(32))"

## 2. copie a chave para o arquivo .env (deve ser criado na raiz do projeto) e atribua a chave: "SECRET_KEY=chave"

## 3. Instalar as dependências e criar as tabelas (dentro de \SeuChecklist):
# pip install -r requirements.txt
# alembic upgrade head

## 4. rodar o backend (/backend): uvicorn app:app --reload

## 5. Subir o frontend (em outro terminal, dentro de /frontend2): 
# npm install
# npm run dev 

## 6. link pro navegador: http://localhost:3000

