import { useEffect, useState, useCallback, useRef, type FormEvent } from 'react';
import { getAuth, post, del } from '../api/client';

interface ChatMensajesProps {
  rol: 'Estudiante' | 'Profesor' | 'Administrador';
  idPersona: string;
  abierto: boolean;
  onToggle: () => void;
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

export default function ChatMensajes({ rol, idPersona, abierto, onToggle }: ChatMensajesProps) {
  const [expandido, setExpandido] = useState(false);
  const [contactos, setContactos] = useState<Contacto[]>([]);
  const [activo, setActivo] = useState('');
  const [activoRol, setActivoRol] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [hilo, setHilo] = useState<MensajeChat[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const listaRef = useRef<HTMLDivElement>(null);

  const cargarContactos = useCallback(async () => {
    try {
      const lista = await getAuth<Contacto[]>('/mensajes/contactos');
      setContactos(lista);
      return lista;
    } catch {
      return [];
    }
  }, []);

  const cargarHilo = useCallback(async (otro: string, rolOtro: string) => {
    if (!otro) return;
    try {
      const res = await getAuth<{ mensajes: MensajeChat[] }>(
        `/mensajes/hilo?otro=${encodeURIComponent(otro)}&rol_otro=${encodeURIComponent(rolOtro)}`,
      );
      setHilo(res.mensajes);
    } catch {
      /* el hilo se reintenta en el proximo refresco */
    }
  }, []);

  // Contactos al montar (para el puntito de mensajes nuevos)
  useEffect(() => {
    cargarContactos().then((lista) => {
      setActivo((prev) => prev || lista[0]?.id || '');
      setActivoRol((prev) => prev || lista[0]?.rol || '');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rol, idPersona]);

  // El hilo activo se recarga al abrir el panel o cambiar de contacto
  useEffect(() => {
    if (abierto && activo) cargarHilo(activo, activoRol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, activo, activoRol]);

  // Refresco automatico cada 10 s (contactos siempre; hilo solo con el panel abierto)
  useEffect(() => {
    const intervalo = setInterval(() => {
      cargarContactos();
      if (abierto && activo) cargarHilo(activo, activoRol);
    }, 10000);
    return () => clearInterval(intervalo);
  }, [abierto, activo, activoRol, cargarContactos, cargarHilo]);

  // Bajar al final cuando llegan mensajes nuevos
  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight;
  }, [hilo, abierto]);

  const elegir = (c: Contacto) => {
    setActivo(c.id);
    setActivoRol(c.rol);
  };

  const eliminarMensaje = async (id: string) => {
    try {
      await del(`/mensajes/${encodeURIComponent(id)}`);
      await Promise.all([cargarHilo(activo, activoRol), cargarContactos()]);
    } catch {
      /* se reintenta en el proximo refresco */
    }
  };

  const borrarHilo = async () => {
    if (!activo) return;
    const nombre = activoInfo?.nombre || activo;
    if (!window.confirm(`¿Borrar toda la conversación con ${nombre}? Quedará vacía.`)) return;
    try {
      await del(
        `/mensajes/hilo?otro=${encodeURIComponent(activo)}&rol_otro=${encodeURIComponent(activoRol)}`,
      );
      await Promise.all([cargarHilo(activo, activoRol), cargarContactos()]);
    } catch {
      /* se reintenta en el proximo refresco */
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const mensaje = texto.trim();
    if (!mensaje || !activo || enviando) return;
    setEnviando(true);
    try {
      await post('/mensajes', { otro: activo, texto: mensaje, rol_otro: activoRol }, true);
      setTexto('');
      await Promise.all([cargarHilo(activo, activoRol), cargarContactos()]);
    } catch {
      /* se reintenta en el proximo refresco */
    } finally {
      setEnviando(false);
    }
  };

  const activoInfo = contactos.find((c) => c.id === activo);
  // Puntito verde y meneo: el ultimo mensaje de algun hilo lo escribio la otra persona
  const hayNuevos = contactos.some((c) => c.ultimo && c.ultimo_de && c.ultimo_de !== rol);
  // Buscador de contactos: filtra por nombre o id mientras se escribe
  const q = busqueda.trim().toLowerCase();
  const visibles = q
    ? contactos.filter((c) => c.nombre.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
    : contactos;

  return (
    <>
      {/* Boton flotante del chat: se menea cuando hay mensajes nuevos */}
      <button
        className={`btn-chat ${hayNuevos && !abierto ? 'con-nuevos' : ''}`}
        onClick={onToggle}
        aria-expanded={abierto}
        aria-label="Mensajes"
        title="Mensajes"
      >
        <span className="btn-chat-icono" aria-hidden="true">💬</span>
        {hayNuevos && !abierto && <span className="btn-chat-punto" aria-hidden="true" />}
      </button>

      {/* Panel flotante estilo mensajeria: contactos + conversacion */}
      {abierto && (
        <div className={`chat-panel ${expandido ? 'expandido' : ''}`}>
          <div className="chat-panel-cab">
            <span className="ia-titulo">✉ Mensajes</span>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className="section-sub">
                {rol === 'Estudiante'
                  ? 'Tus profesores'
                  : rol === 'Profesor'
                    ? 'Tus estudiantes'
                    : 'Estudiantes y profesores'}
              </span>
              <button
                className="chat-expandir"
                onClick={() => setExpandido((e) => !e)}
                title={expandido ? 'Reducir' : 'Ampliar chat'}
                aria-label={expandido ? 'Reducir chat' : 'Ampliar chat'}
              >
                {expandido ? '⤡' : '⤢'}
              </button>
            </div>
          </div>

          <div className="chat-panel-grid">
            {/* Contactos con buscador */}
            <aside className="chat-contactos">
              <input
                className="chat-buscador"
                placeholder="🔍 Buscar..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                aria-label="Buscar contactos"
              />
              {visibles.map((c) => (
                <button
                  key={c.id}
                  className={`chat-contacto ${c.id === activo ? 'activo' : ''}`}
                  onClick={() => elegir(c)}
                >
                  <strong>
                    {c.nombre}
                    <span className="chat-rol">{c.rol}</span>
                  </strong>
                  <span>{c.ultimo ? c.ultimo.slice(0, 34) : 'Sin mensajes'}</span>
                </button>
              ))}
              {visibles.length === 0 && (
                <p className="section-sub" style={{ padding: 10, fontSize: 11 }}>
                  {contactos.length === 0
                    ? 'Sin contactos todavía.'
                    : 'Ningún contacto coincide con la búsqueda.'}
                </p>
              )}
            </aside>

            {/* Conversacion */}
            <div className="chat-hilo">
              {activo ? (
                <>
                  <div className="chat-hilo-cab">
                    <strong>{activoInfo?.nombre || activo}</strong>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className="chip teal">{activoInfo?.rol || 'Chat'}</span>
                      {hilo.length > 0 && (
                        <button
                          className="chat-borrar-hilo"
                          title="Borrar toda la conversación"
                          aria-label="Borrar toda la conversación"
                          onClick={borrarHilo}
                        >
                          🗑
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="chat-hilo-lista" ref={listaRef}>
                    {hilo.map((m) => (
                      <div
                        key={m.id_mensaje}
                        className={`chat-burbuja ${m.enviado_por === rol ? 'mio' : 'suyo'}`}
                      >
                        <span>{m.texto}</span>
                        <span className="chat-fecha">{formatoHora(m.fecha)}</span>
                        <button
                          className="chat-eliminar"
                          title="Eliminar mensaje"
                          aria-label="Eliminar mensaje"
                          onClick={() => eliminarMensaje(m.id_mensaje)}
                        >
                          ×
                        </button>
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
                  Elige un contacto para conversar.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
