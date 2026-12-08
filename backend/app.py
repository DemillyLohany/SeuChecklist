from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from models.tarefa_model import Tarefas
from models.usuario_model import Usuarios

from rotas.tarefas import router as tarefas_router
from rotas.usuarios import router as usuarios_router


app = FastAPI(
    title="SeuChecklist API",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Início"])
def inicio():
    return {"status": "API online"}

app.include_router(usuarios_router, tags=["Usuários"])
app.include_router(tarefas_router, tags=["Tarefas"])