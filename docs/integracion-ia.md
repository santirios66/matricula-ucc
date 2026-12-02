# Guia de integracion de IA (chatbot) — pendiente de integrar

Este documento explica como funcionaria un asistente con IA dentro del portal y que haria falta para integrarlo. **No esta implementado a proposito**: la decision del equipo fue dejar el punto de extension documentado para que se integre despues, sin meter claves ni costos al proyecto academico.

## Como funcionaria

Un chatbot de IA no es "magia dentro del sistema": es un **endpoint nuevo de la API** que recibe la pregunta del usuario, arma un mensaje de contexto (reglas del sistema, datos del estudiante que consulta) y lo manda a una **API externa de modelo de lenguaje (LLM)**. El modelo responde y la API se la devuelve al portal.

```mermaid
sequenceDiagram
    participant E as Estudiante (React)
    participant A as API FastAPI
    participant IA as API de IA (LLM externo)
    E->>A: POST /chatbot {"pregunta": "..."}
    A->>A: Arma el contexto (rol, matriculas, reglas)
    A->>IA: Pregunta + contexto (con la clave IA_API_KEY)
    IA-->>A: Respuesta en texto
    A-->>E: {"respuesta": "..."}
```

Puntos clave del diseno:

- El endpoint exigiria sesion (`autenticar`) para saber el rol y no filtrar datos ajenos.
- El contexto se construiria con datos **propios del usuario que pregunta** (sus materias, sus tareas) mas las reglas del sistema: nada de enviar la base completa al modelo externo.
- La clave de la API viviria en `backend/.env` (`IA_API_KEY`), nunca en el codigo ni en el repositorio.

## Que se necesita para integrarlo

1. **Clave de una API de IA** (una de las opciones gratuitas de abajo).
2. Una dependencia HTTP asincrona en `backend/requirements.txt` (por ejemplo `httpx`).
3. Un endpoint `POST /chatbot` en `backend/app/routers/` (nuevo archivo `chatbot.py`) que:
   - valide la sesion,
   - consulte el contexto propio del usuario,
   - llame a la API externa con `httpx.AsyncClient`,
   - devuelva `{"respuesta": "..."}`.
4. Un componente de chat en `frontend-react/src/components/` (input + historial en pantalla).

## Opciones con nivel gratuito (para una demo academica)

| Proveedor | Nivel gratis | Notas |
|---|---|---|
| **Google Gemini API** | Si, generoso para desarrollo | Se activa desde Google AI Studio con una cuenta de Gmail; buen espanol y rapido. |
| **Groq** | Si | Muy rapido, sirve modelos abiertos (Llama); ideal para demos. |
| **OpenRouter** | Si, con modelos marcados `:free` | Puente a varios modelos con un solo formato de API. |
| **OpenAI** | No (de pago) | La opcion mas conocida pero requiere tarjeta. |

Para este proyecto, **Gemini** o **Groq** serian la eleccion natural: cuenta gratis, sin tarjeta, y suficiente para un asistente de preguntas frecuentes.

## Recomendacion del equipo

Dejarlo **sin integrar** por ahora:

- el proyecto es academico y el asistente no aporta a las reglas de negocio evaluadas;
- cualquier clave en `.env` expira o se comparte mal, y la demo quedaria dependiendo de internet;
- la guia queda lista para que quien quiera lo agregue en unas horas siguiendo los pasos de arriba.

Lo que SI existe hoy y cubre la misma necesidad sin IA: la documentacion de reglas (`reglas_negocio.md`), la guia por rol (`frontend.md`) y los mensajes exactos de la API en cada rechazo.
