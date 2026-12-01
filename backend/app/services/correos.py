# ==========================================
# ARCHIVO: services/correos.py
# FUNCION: Envio de correos por SMTP (Gmail u otro servidor TLS) con plantilla HTML.
# ==========================================

import html
import os
import smtplib
from email.header import Header
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")


def smtp_configurado() -> bool:
    """True si hay servidor SMTP y credenciales en las variables de entorno."""
    return bool(os.getenv("SMTP_HOST") and os.getenv("SMTP_USER") and os.getenv("SMTP_PASS"))


def plantilla_recuperacion_html(usuario: str, rol: str, token: str, minutos: int = 15) -> str:
    """Genera el HTML del correo de recuperacion con estilo Campus UCC."""
    u = html.escape(usuario)
    r = html.escape(rol)
    t = html.escape(token)
    return f"""<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Recuperacion de clave - Campus UCC</title></head>
<body style="margin:0;padding:28px 16px;background:#0a0e13;font-family:'Segoe UI',Arial,sans-serif;color:#e8edf2;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#0f151c;border:1px solid #1e2936;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:26px 28px;border-bottom:1px solid #1e2936;background:linear-gradient(135deg,#0d2528,#0f151c);">
        <span style="display:inline-block;width:36px;height:36px;line-height:36px;text-align:center;border-radius:10px;background:#00d4aa;color:#0a0e13;font-weight:800;font-size:18px;margin-right:10px;">U</span>
        <strong style="font-size:19px;color:#e8edf2;vertical-align:middle;">Campus UCC</strong>
        <span style="display:block;font-size:11px;color:#8b95a5;margin-top:6px;letter-spacing:1.2px;text-transform:uppercase;">Gestion Academica · Recuperacion de clave</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <p style="margin:0 0 12px;font-size:15px;color:#e8edf2;">Hola <strong>{u}</strong> <span style="color:#00d4aa;font-size:12px;">({r})</span>,</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#b8c2cf;">
          Recibimos una solicitud para restablecer la contrasena de tu cuenta en el portal academico.
          Usa el siguiente codigo temporal para confirmar tu nueva clave:
        </p>
        <div style="margin:20px 0;padding:16px 18px;background:#141b24;border:1px solid rgba(0,212,170,0.35);border-radius:10px;text-align:center;">
          <div style="font-size:11px;color:#8b95a5;letter-spacing:1.4px;text-transform:uppercase;margin-bottom:6px;">Codigo de recuperacion</div>
          <code style="font-family:Consolas,'Courier New',monospace;font-size:15px;font-weight:700;color:#00d4aa;word-break:break-all;">{t}</code>
        </div>
        <p style="margin:0 0 10px;font-size:13px;color:#fbbf24;">
          Este codigo es de un solo uso y vence en <strong>{minutos} minutos</strong>.
        </p>
        <p style="margin:0;font-size:12.5px;line-height:1.5;color:#8b95a5;">
          Si no solicitaste este cambio, ignora este correo: tu contrasena actual seguira intacta.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#0b1016;border-top:1px solid #1e2936;font-size:11px;color:#6c7788;text-align:center;line-height:1.5;">
        Desarrollado por <strong style="color:#9aa5b4;">Santiago Patino Rios</strong> y <strong style="color:#9aa5b4;">Jairo Enrique Arboleda Trujillo</strong><br>
        Ingenieria de Sistemas · Universidad Cooperativa de Colombia, Sede Cali
      </td>
    </tr>
  </table>
</body>
</html>"""


def enviar_correo(destinatario: str, asunto: str, cuerpo_texto: str, cuerpo_html: str | None = None) -> bool:
    """Envia el correo por SMTP STARTTLS y devuelve True si se entrego."""
    if not smtp_configurado():
        return False
    try:
        remitente = os.getenv("SMTP_FROM") or os.getenv("SMTP_USER") or "no-reply@matricula-ucc.local"
        mensaje = MIMEMultipart("alternative")
        mensaje["Subject"] = str(Header(asunto, "utf-8"))
        mensaje["From"] = remitente
        mensaje["To"] = destinatario
        mensaje.attach(MIMEText(cuerpo_texto, "plain", "utf-8"))
        if cuerpo_html:
            mensaje.attach(MIMEText(cuerpo_html, "html", "utf-8"))

        host = os.getenv("SMTP_HOST", "smtp.gmail.com")
        port = int(os.getenv("SMTP_PORT", "587"))
        with smtplib.SMTP(host, port, timeout=10) as servidor:
            servidor.ehlo()
            servidor.starttls()
            servidor.ehlo()
            servidor.login(os.getenv("SMTP_USER", ""), os.getenv("SMTP_PASS", ""))
            servidor.sendmail(remitente, [destinatario], mensaje.as_string())
        return True
    except Exception as error:
        print(f"[correos] no se pudo enviar a {destinatario}: {error}")
        return False
