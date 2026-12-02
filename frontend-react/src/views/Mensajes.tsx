import { useEffect, useState, useCallback, useRef, type FormEvent } from 'react';
import { getAuth, post } from '../api/client';

interface MensajesProps {
  rol: 'Estudiante' | 'Profesor';
  idPersona: string;
}

interface Contacto {
  id: string;
  nombre: string;
  rol: string;
  ultimo?: string | null;
  ultimo_fecha?: string | null;
  ultimo_de?: string | null;
}

interface MensajeChat {
  id_mensaje: string;
  texto: string;
  enviado_por: string;
  fecha: string;
}

const formatoHora = (iso: string | null | undefined): string => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

export default function Mensajes({ rol, idPersona }: MensajesProps) {
  const [contactos, setContactos] = useState<Contacto[]>([]);
  const [activo, setActivo] = useState('');
  const [hilo, setHilo] = useState<MensajeChat[]>([]);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const listaRef = useRef<HTMLDivElement>(null);

  const cargarContactos = useCallback(async () => {
    try {
      const lista = await getAuth<Contacto[]>('/mensajes/contactos');
      setContactos(lista);
      return lista;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los contactos.');
      return [];
    }
  }, []);

  const cargarHilo = useCallback(async (otro: string) => {
    if (!otro) return;
    try {
      const res = await getAuth<{ mensajes: MensajeChat[] }>(`/mensajes/hilo?otro=${encodeURIComponent(otro)}`);
      setHilo(res.mensajes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la conversación.');
    }
  }, []);

  // Carga inicial
  useEffect(() => {
    setCargando(true);
    setError('');
    cargarContactos().then((lista) => {
      setCargando(false);
      setActivo((prev) => prev || lista[0]?.id || '');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rol, idPersona]);

  // El hilo activo se recarga al cambiar de contacto
  useEffect(() => {
    if (activo) cargarHilo(activo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo]);

  // Refresco automatico cada 10 s para ver respuestas nuevas sin recargar
  useEffect(() => {
    const intervalo = setInterval(() => {
      cargarContactos();
      if (activo) cargarHilo(activo);
    }, 10000);
    return () => clearInterval(intervalo);
  }, [activo, cargarContactos, cargarHilo]);

  // Bajar al final cuando llegan mensajes nuevos
  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight;
  }, [hilo]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const mensaje = texto.trim();
    if (!mensaje || !activo || enviando) return;
    setEnviando(true);
    try {
      await post('/mensajes', { otro: activo, texto: mensaje }, true);
      setTexto('');
      await Promise.all([cargarHilo(activo), cargarContactos()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
    } finally {
      setEnviando(false);
    }
  };

  const activoInfo = contactos.find((c) => c.id === activo);

  if (cargando) {
    return <div className="stat-card skeleton" style={{ minHeight: 320 }} />;
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}

      <div className="registro-header">
        <div>
          <h2 className="section-title">Mensajes</h2>
          <p className="section-sub">
            {rol === 'Estudiante'
              ? 'Conversa con los profesores de tus materias matriculadas.'
              : 'Conversa con los estudiantes matriculados en tus materias.'}
          </p>
        </div>
      </div>

      <div className="chat-layout">
        {/* Lista de contactos */}
        <aside className="chat-contactos">
          {contactos.map((c) => (
            <button
              key={c.id}
              className={`chat-contacto ${c.id === activo ? 'activo' : ''}`}
              onClick={() => setActivo(c.id)}
            >
              <strong>{c.nombre}</strong>
              <span>{c.ultimo ? c.ultimo.slice(0, 42) : 'Sin mensajes todavía'}</span>
            </button>
          ))}
          {contactos.length === 0 && (
            <p className="section-sub" style={{ padding: 12 }}>
              No tienes contactos con quien conversar todavía.
            </p>
          )}
        </aside>

        {/* Conversacion activa */}
        <section className="chat-hilo">
          {activo ? (
            <>
              <div className="chat-hilo-cab">
                <strong>{activoInfo?.nombre || activo}</strong>
                <span className="chip teal">{activoInfo?.rol || 'Chat'}</span>
              </div>
              <div className="chat-hilo-lista" ref={listaRef}>
                {hilo.map((m) => (
                  <div key={m.id_mensaje} className={`chat-burbuja ${m.enviado_por === rol ? 'mio' : 'suyo'}`}>
                    <span>{m.texto}</span>
                    <span className="chat-fecha">{formatoHora(m.fecha)}</span>
                  </div>
                ))}
                {hilo.length === 0 && (
                  <p className="section-sub" style={{ textAlign: 'center', padding: 24 }}>
                    Aún no hay mensajes. Escribe el primero.
                  </p>
                )}
              </div>
              <form className="ia-form" onSubmit={enviar}>
                <input
                  className="input-field"
                  placeholder="Escribe un mensaje..."
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  maxLength={1000}
                />
                <button type="submit" className="btn-primary" disabled={enviando || !texto.trim()}>
                  {enviando ? '…' : 'Enviar'}
                </button>
              </form>
            </>
          ) : (
            <p className="section-sub" style={{ textAlign: 'center', padding: 24 }}>
              Elige un contacto para empezar a conversar.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
