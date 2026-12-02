import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { get, getAuth, postForm, put } from '../../api/client';
import type { Materia, Tarea, EntregasRespuesta } from '../../api/types';

interface TareasProfesorProps {
  idProfesor: string;
}

const formatoFecha = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

export default function TareasProfesor({ idProfesor }: TareasProfesorProps) {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [filtroMateria, setFiltroMateria] = useState('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [entregas, setEntregas] = useState<Record<string, EntregasRespuesta>>({});
  const [califInput, setCalifInput] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ id_materia: '', tipo: 'taller', momento: '1', fecha_limite: '', titulo: '', descripcion: '' });
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [mats, ts] = await Promise.all([
        get<Materia[]>('/materias/'),
        getAuth<Tarea[]>('/tareas/'),
      ]);
      const mias = mats.filter((m) => m.id_profesor === idProfesor);
      setMaterias(mias);
      setTareas(ts);
      setForm((prev) => ({ ...prev, id_materia: prev.id_materia || mias[0]?.id_materia || '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las tareas.');
    } finally {
      setCargando(false);
    }
  }, [idProfesor]);

  useEffect(() => { cargar(); }, [cargar]);

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    const fd = new FormData();
    fd.append('id_materia', form.id_materia);
    fd.append('tipo', form.tipo);
    fd.append('momento', form.momento);
    fd.append('fecha_limite', form.fecha_limite);
    fd.append('titulo', form.titulo.trim());
    fd.append('descripcion', form.descripcion.trim());
    try {
      const creada = await postForm<Tarea>('/tareas/', fd, true);
      setAviso(`Tarea creada: ${creada.titulo} (${creada.id_tarea})`);
      setForm((prev) => ({ ...prev, titulo: '', descripcion: '' }));
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la tarea.');
    }
  };

  const toggleEntregas = async (idTarea: string) => {
    if (abierta === idTarea) { setAbierta(null); return; }
    setAbierta(idTarea);
    try {
      const res = await getAuth<EntregasRespuesta>(`/tareas/${encodeURIComponent(idTarea)}/entregas`);
      setEntregas((prev) => ({ ...prev, [idTarea]: res }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las entregas.');
    }
  };

  const calificar = async (idTarea: string, idEntrega: string, cedula: string) => {
    const val = parseFloat(califInput[idEntrega] ?? '');
    if (Number.isNaN(val) || val < 0 || val > 5) {
      setError('La calificación debe estar entre 0.0 y 5.0.');
      return;
    }
    try {
      await put(`/tareas/${encodeURIComponent(idTarea)}/entregas/${encodeURIComponent(idEntrega)}/calificacion`, { calificacion: val });
      setAviso(`Calificación ${val.toFixed(1)} guardada para ${cedula}.`);
      const res = await getAuth<EntregasRespuesta>(`/tareas/${encodeURIComponent(idTarea)}/entregas`);
      setEntregas((prev) => ({ ...prev, [idTarea]: res }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo calificar.');
    }
  };

  const filtradas = filtroMateria ? tareas.filter((t) => t.id_materia === filtroMateria) : tareas;

  if (cargando) {
    return <div className="stat-card skeleton" style={{ minHeight: 160 }} />;
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      {aviso && (
        <p className="login-error" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)', color: 'var(--teal)' }}>
          {aviso}
        </p>
      )}

      <form className="stat-card" onSubmit={crear} style={{ gap: 14 }}>
        <h3 className="section-title" style={{ fontSize: 16 }}>Nueva actividad</h3>
        <div className="form-grid">
          <div className="input-group">
            <label className="input-label">Materia</label>
            <select
              className="input-field"
              value={form.id_materia}
              onChange={(e) => setForm({ ...form, id_materia: e.target.value })}
              required
            >
              {materias.map((m) => <option key={m.id_materia} value={m.id_materia}>{m.id_materia} · {m.nombre_curso}</option>)}
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Tipo</label>
            <select className="input-field" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              <option value="taller">Taller</option>
              <option value="quiz">Quiz</option>
              <option value="examen">Examen</option>
              <option value="trabajo">Trabajo</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Momento</label>
            <select className="input-field" value={form.momento} onChange={(e) => setForm({ ...form, momento: e.target.value })}>
              <option value="1">Momento 1</option>
              <option value="2">Momento 2</option>
              <option value="3">Momento 3</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Fecha límite</label>
            <input
              type="datetime-local"
              className="input-field"
              value={form.fecha_limite}
              onChange={(e) => setForm({ ...form, fecha_limite: e.target.value })}
              required
            />
          </div>
          <div className="input-group" style={{ gridColumn: '1/-1' }}>
            <label className="input-label">Título</label>
            <input
              type="text"
              className="input-field"
              placeholder="Taller 1 - Programación"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              required
            />
          </div>
          <div className="input-group" style={{ gridColumn: '1/-1' }}>
            <label className="input-label">Descripción</label>
            <input
              type="text"
              className="input-field"
              placeholder="Instrucciones y entregables"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              required
            />
          </div>
        </div>
        <div>
          <button type="submit" className="btn-primary">Crear tarea</button>
        </div>
      </form>

      <div className="registro-header">
        <h3 className="section-title" style={{ fontSize: 16 }}>Tareas publicadas ({filtradas.length})</h3>
        <label className="registro-select">
          <span>Materia</span>
          <select value={filtroMateria} onChange={(e) => setFiltroMateria(e.target.value)} className="input-field" style={{ width: 220 }}>
            <option value="">Todas</option>
            {materias.map((m) => <option key={m.id_materia} value={m.id_materia}>{m.id_materia} · {m.nombre_curso}</option>)}
          </select>
        </label>
      </div>

      <div className="tareas-lista">
        {filtradas.map((t) => {
          const det = entregas[t.id_tarea];
          return (
            <div key={t.id_tarea} className="stat-card" style={{ padding: 16 }}>
              <div className="tarea-fila" style={{ padding: 0, border: 'none', background: 'transparent' }}>
                <div className="tarea-fila-left">
                  <span className="tarea-titulo">{t.titulo}</span>
                  <div className="tarea-meta">
                    <span className="chip teal">{t.id_materia}</span>
                    <span className="chip">{t.tipo}</span>
                    {t.momento && <span className="chip">Momento {t.momento}</span>}
                    <span className="chip">Límite: {formatoFecha(t.fecha_limite)}</span>
                  </div>
                </div>
                <div className="tarea-fila-right">
                  <span className="chip green">{t.entregas_recibidas ?? 0} / {t.matriculados ?? 0} entregaron</span>
                  <button className="btn-ghost" onClick={() => toggleEntregas(t.id_tarea)}>
                    {abierta === t.id_tarea ? 'Ocultar ▴' : 'Ver entregas ▾'}
                  </button>
                </div>
              </div>
              {abierta === t.id_tarea && det && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  {det.entregas.length > 0 ? (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Estudiante</th>
                            <th>Subida</th>
                            <th>Comentario</th>
                            <th>Entrega</th>
                            <th>Calificación</th>
                          </tr>
                        </thead>
                        <tbody>
                          {det.entregas.map((e, idx) => {
                            const vigente = det.entregas.findIndex((x) => x.cedula === e.cedula) === idx;
                            return (
                            <tr key={e.id_entrega}>
                              <td><span className="chip teal">{e.cedula}</span> {e.nombre}</td>
                              <td>{formatoFecha(e.subida_en)}</td>
                              <td>{e.comentario || '—'}</td>
                              <td>{vigente ? <span className="chip green">Válida</span> : <span className="chip">Anterior</span>}</td>
                              <td style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <input
                                  type="number"
                                  min="0"
                                  max="5"
                                  step="0.1"
                                  className="input-field"
                                  style={{ width: 80, padding: '6px 8px' }}
                                  value={califInput[e.id_entrega] ?? (e.calificacion != null ? String(e.calificacion) : '')}
                                  onChange={(ev) => setCalifInput({ ...califInput, [e.id_entrega]: ev.target.value })}
                                />
                                <button
                                  className="btn-primary"
                                  style={{ padding: '6px 12px', fontSize: 12 }}
                                  onClick={() => calificar(t.id_tarea, e.id_entrega, e.cedula)}
                                >
                                  Guardar
                                </button>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="section-sub">Sin entregas recibidas todavía.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtradas.length === 0 && (
          <div className="stat-card" style={{ textAlign: 'center', padding: 36 }}>
            <span className="section-sub">No hay tareas en esta selección.</span>
          </div>
        )}
      </div>
    </>
  );
}
