import { useState, type FormEvent } from 'react';
import { post, ApiError } from '../api/client';

interface AsistenteIAProps {
  abierto: boolean;
  onToggle: () => void;
}

interface Mensaje {
  esUsuario: boolean;
  texto: string;
}

const SALUDO: Mensaje = {
  esUsuario: false,
  texto: 'Hola, soy el asistente de Campus UCC. Preguntame lo que necesites: tus materias, requisitos, creditos, tareas o como usar el portal.',
};

export default function AsistenteIA({ abierto, onToggle }: AsistenteIAProps) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([SALUDO]);
  const [pregunta, setPregunta] = useState('');
  const [pensando, setPensando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const texto = pregunta.trim();
    if (!texto || pensando) return;
    setPregunta('');
    const historial = mensajes.slice(1).map((m) => ({ esUsuario: m.esUsuario, texto: m.texto }));
    setMensajes((prev) => [...prev, { esUsuario: true, texto }]);
    setPensando(true);
    try {
      // La IA puede tardar mas que el resto de la API: timeout propio de 75 s
      const res = await post<{ respuesta: string }>('/chatbot', { pregunta: texto, historial }, true, 75000);
      setMensajes((prev) => [...prev, { esUsuario: false, texto: res.respuesta }]);
    } catch (err) {
      const detalle = err instanceof ApiError ? err.message : 'No se pudo consultar el asistente.';
      setMensajes((prev) => [...prev, { esUsuario: false, texto: `Lo siento, ${detalle}` }]);
    } finally {
      setPensando(false);
    }
  };

  return (
    <>
      {/* Boton flotante del asistente */}
      <button
        className="btn-ia"
        onClick={onToggle}
        aria-expanded={abierto}
        title="Asistente con IA"
      >
        <span className="btn-ia-pulso" aria-hidden="true" />
        <span aria-hidden="true">◈</span>
        <span>{abierto ? 'Cerrar' : 'Asistente IA'}</span>
      </button>

      {/* Panel de chat */}
      {abierto && (
        <div className="ia-panel">
          <div className="ia-panel-cab">
            <span className="ia-titulo">◈ Asistente de Campus UCC</span>
            <span className="chip green">IA</span>
          </div>

          <div className="ia-mensajes">
            {mensajes.map((m, i) => (
              <div key={i} className={`ia-msg ${m.esUsuario ? 'ia-user' : 'ia-bot'}`}>
                {m.texto}
              </div>
            ))}
            {pensando && (
              <div className="ia-msg ia-bot ia-pensando">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form className="ia-form" onSubmit={enviar}>
            <input
              className="input-field"
              placeholder="Pregunta lo que necesites..."
              value={pregunta}
              onChange={(e) => setPregunta(e.target.value)}
              maxLength={500}
            />
            <button type="submit" className="btn-primary" disabled={pensando || !pregunta.trim()}>
              {pensando ? '…' : 'Enviar'}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
