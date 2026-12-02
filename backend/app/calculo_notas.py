# Fachada de compatibilidad -> implementacion real en app/services/calculo_notas.py
try:
    from app.services.calculo_notas import calcular_notas_por_momento, sugerencias_por_materia
except ImportError:
    from services.calculo_notas import calcular_notas_por_momento, sugerencias_por_materia

__all__ = ["calcular_notas_por_momento", "sugerencias_por_materia"]
