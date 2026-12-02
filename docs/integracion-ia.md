# Asistente con IA (Gemini) — implementado

El portal trae un **asistente con IA** (boton flotante "Asistente IA" abajo a la derecha): responde en espanol con el contexto del usuario que pregunta (sus materias activas, sus tareas, las reglas del sistema). Funciona para los tres roles.

Solo falta **una clave gratuita de Google AI Studio** para activarlo: sin la clave, el chat responde con las instrucciones de configuracion en lugar de inventar.

## Como activarlo (5 minutos)

1. Entra a **aistudio.google.com** con tu cuenta de Google (la misma de tu suscripcion Gemini sirve).
2. Pulsa **"Get API key"** y crea/copia una clave.
3. Agrega la clave en `backend/.env` (archivo local, nunca se publica):
   ```ini
   IA_API_KEY=tu_clave_aqui
   # Opcional, el modelo por defecto es:
   IA_MODEL=gemini-2.0-flash
   ```
4. Reinicia la API (`uvicorn app.main:app --reload`) y abre el boton **Asistente IA** del portal.

## Como funciona

```mermaid
sequenceDiagram
    participant U as Usuario (React)
    participant A as API FastAPI
    participant G as Gemini (Google)
    U->>A: POST /chatbot {pregunta, historial}
    A->>A: Contexto propio del rol (materias, tareas, reglas)
    A->>G: Prompt + historial (con IA_API_KEY en .env)
    G-->>A: Respuesta en texto
    A-->>U: {"respuesta": "..."}
```

- **Endpoint**: `POST /chatbot` (`backend/app/routers/chatbot.py`), exige sesion y usa el rol para armar el contexto.
- **Historial**: el chat envia los ultimos 6 mensajes para que la conversacion tenga sentido.
- **Sin clave** (`503`): el chat muestra las instrucciones de arriba en vez de fallar en silencio.
- **Seguridad**: la clave vive solo en `backend/.env` (gitignored); el modelo recibe el contexto del usuario que pregunta, nunca datos de terceros.

## Opciones de proveedor (nivel gratuito)

| Proveedor | Nivel gratis | Notas |
|---|---|---|
| **Google Gemini API** | Si | El usado por el asistente; clave desde aistudio.google.com con cuenta de Gmail. |
| **Groq** | Si | Muy rapido; habria que cambiar la URL del modelo en `chatbot.py`. |
| **OpenRouter** | Si, modelos `:free` | Formato similar; mismo cambio de URL. |
| **OpenAI** | No (de pago) | Requiere tarjeta. |

Para cambiar de proveedor basta editar `_llamar_gemini` en `chatbot.py`: la llamada es un POST con el historial en formato `contents` y una clave en el header o query.
