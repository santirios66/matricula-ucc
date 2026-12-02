# Guia de presentacion — API + Portal (5 minutos)

Todo se ejecuta en tu PC, sin instalar nada nuevo. Solo dos terminales y un navegador.

## 0. Antes de empezar (una sola vez, ya hecho)

1. **PostgreSQL corriendo** y base de datos con las migraciones V1 a V12 aplicadas en orden (pgAdmin → Query Tool).
2. **`backend/.env`** copiado de `backend/.env.example` con tus datos reales (no esta en GitHub, no lo compartas).
3. **Cuenta de administrador** creada: `python backend/app/crear_admin.py` — la clave temporal se muestra una sola vez.
4. **Dependencias**: `pip install -r backend/requirements.txt` y `npm install` dentro de `frontend-react/`.

## 1. Levantar la API (terminal 1)

```powershell
cd backend
uvicorn app.main:app --reload
```

Queda en `http://127.0.0.1:8000`. Dejala abierta.

## 2. Levantar el portal (terminal 2)

```powershell
cd frontend-react
npm run dev
```

Queda en `http://localhost:5174`. Dejalo abierto.

## 3. Enlaces que se abren en tu PC

| Enlace | Que es |
|---|---|
| `http://localhost:8000/docs` | Documentacion interactiva de la API (Swagger) |
| `http://localhost:5174` | Portal web React |

Ambos funcionan mientras las dos terminales sigan corriendo.

## 4. Guion de la demo (aprox. 5 minutos)

**Minuto 0-1 · El repo en GitHub**
Abre `github.com/santirios66/matricula-ucc`: muestra el README con los diagramas (arquitectura, modelo de datos y flujo de matricula en Mermaid), el badge de CI verde y las carpetas `backend/`, `frontend-react/` y `docs/` cada una con su README.

**Minuto 1-2 · La API en `/docs`**
Abre `http://localhost:8000/docs` → `GET /facultades/` → *Try it out* → **200** con los catalogos. Luego `POST /auth/login` con admin → **200** devolviendo `rol` y **`token` JWT**. Señala el boton **Authorize**: el token va en `Authorization: Bearer`.

**Minuto 2-3 · El portal**
Abre `http://localhost:5174`: entra como estudiante `1001` → **Matricular**: muestra el tablero por semestres, arrastra una materia al carrito, señala la barra de creditos 6-19 y el bloque "Mi matricula del periodo". Cambia a la vista **Lista** y al **tema claro** con el boton de la cabecera para mostrar el design system.

**Minuto 3-4 · Reglas de negocio en vivo**
Intenta confirmar con creditos fuera de rango o materias que cruzan horario: la API rechaza con 409/422 y el portal muestra el mensaje exacto. Luego entra como admin → **Programas → Ver plan**: mueve una materia de semestre y alternala entre obligatoria y electiva en vivo.

**Minuto 4-5 · Seguridad por rol**
Con el estudiante intenta tocar datos ajenos: `403`. Menciona el bloqueo tras 5 intentos fallidos (429), la recuperacion por correo en 3 pasos desde el login y que las claves se guardan con PBKDF2-SHA256 de 200.000 iteraciones.

## 5. Tres preguntas probables del profe

**¿Donde guarda las contrasenas?**
Nunca en texto: `security/seguridad.py` genera sal aleatoria y aplica PBKDF2-SHA256 con 200.000 iteraciones; en la tabla `usuarios` solo van `sal` y `password_hash`, verificadas con comparacion en tiempo constante. La API devuelve JWT firmados, no credenciales.

**¿Que pasa si dos personas matriculan a la vez la misma materia?**
La base protege con `UNIQUE (cedula, id_materia, periodo)`: el segundo insert lanza `UniqueViolation`, que la API convierte en 409. El carrito por lote va en **una transaccion**: si algo falla, rollback y no queda nada parcial.

**¿Como se autentican las peticiones?**
JWT Bearer: el login firma un token y cada peticion lo envia en `Authorization: Bearer`; la API verifica la firma y el rol antes de tocar datos. El respaldo `X-Usuario`/`X-Clave` se mantiene por compatibilidad, pero el portal usa el token.

## Checklist rapido para el dia de la demo

- [ ] PostgreSQL activo y base con V1 a V12 aplicadas
- [ ] `backend/.env` con tus datos (no lo muestres en pantalla)
- [ ] Cuenta admin con clave conocida
- [ ] Terminal 1: `uvicorn app.main:app --reload` (desde `backend/`)
- [ ] Terminal 2: `npm run dev` (desde `frontend-react/`)
- [ ] Navegador: `localhost:8000/docs` y `localhost:5174`
