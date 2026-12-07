from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Os modelos são importados para ficarem registrados no SQLModel
from models.tarefa_model import Tarefas
from models.usuario_model import Usuarios

from rotas.tarefas import router as tarefas_router
from rotas.usuarios import router as usuarios_router

from sqlmodel import SQLModel
from database import engine
from models import usuario_model, tarefa_model


app = FastAPI(
    title="SeuChecklist API",
    version="1.0.0",
)

SQLModel.metadata.create_all(engine)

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


@app.get("/")
def inicio():
    return {"status": "API online"}


app.include_router(usuarios_router)
app.include_router(tarefas_router)