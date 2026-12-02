# Fachada de compatibilidad -> implementacion real en app/services/correos.py
try:
    from app.services.correos import enviar_correo, plantilla_recuperacion_html, smtp_configurado
except ImportError:
    from services.correos import enviar_correo, plantilla_recuperacion_html, smtp_configurado

__all__ = ["smtp_configurado", "plantilla_recuperacion_html", "enviar_correo"]
