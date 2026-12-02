import { useEffect, useState, useCallback } from 'react';
import { get, getAuth, post, put, del } from '../../api/client';
import { ApiError } from '../../api/client';
import type { MateriaDisponible, Periodo, MatriculaLoteRespuesta, HistorialPeriodo } from '../../api/types';

interface MatricularProps {
  cedula: string;
}

const MIN_CREDITOS = 6;
const MAX_CREDITOS = 19;

function hayCruce(a: MateriaDisponible, b: MateriaDisponible): boolean {
  if (!a.dia || !b.dia || a.dia !== b.dia) return false;
  const hi = (m: MateriaDisponible) => String(m.hora_inicio || '').slice(0, 5);
  const hf = (m: MateriaDisponible) => String(m.hora_fin || '').slice(0, 5);
  return hi(a) < hf(b) && hi(b) < hf(a);
}

export default function Matricular({ cedula }: MatricularProps) {
  const [materias, setMaterias] = useState<MateriaDisponible[]>([]);
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [periodoGuardada, setPeriodoGuardada] = useState('');
  const [guardada, setGuardada] = useState<HistorialPeriodo | null>(null);
  const [materiaAgregar, setMateriaAgregar] = useState('');
  const [carrito, setCarrito] = useState<Set<string>>(new Set());
  const [arrastrando, setArrastrando] = useState(false);
  const [sobreCarrito, setSobreCarrito] = useState(false);
  const [vistaMaterias, setVistaMaterias] = useState<'tablero' | 'lista'>('tablero');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [cargando, setCargando] = useState(true);
  const [confirmando, setConfirmando] = useState(false);

  const hoy = new Date();
  const periodoAbierto = periodos.find((p) => {
    const ini = p.fecha_inicio ? new Date(p.fecha_inicio + 'T00:00:00') : null;
    const fin = p.fecha_fin ? new Date(p.fecha_fin + 'T23:59:59') : null;
    return ini && fin && hoy >= ini && hoy <= fin;
  });

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [mats, pers] = await Promise.all([
        get<MateriaDisponible[]>(`/estudiantes/${cedula}/materias-disponibles`),
        get<Periodo[]>('/periodos/'),
      ]);
      const ordenados = [...pers].sort((a, b) => String(b.fecha_inicio || '').localeCompare(String(a.fecha_inicio || '')));
      setMaterias(mats);
      setPeriodos(ordenados);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las materias.');
    } finally {
      setCargando(false);
    }
  }, [cedula]);

  const cargarGuardada = useCallback(async (per: string) => {
    if (!per) return;
    try {
      const h = await getAuth<HistorialPeriodo>(
        `/estudiantes/${cedula}/matriculas?periodo=${encodeURIComponent(per)}`,
      );
      setGuardada(h);
    } catch {
      setGuardada(null);
    }
  }, [cedula]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Al cargar los periodos se selecciona primero el periodo en curso; si no hay, el mas reciente
  useEffect(() => {
    if (!periodos.length || periodoGuardada) return;
    const ref = new Date();
    const abierto = periodos.find((p) => {
      const ini = p.fecha_inicio ? new Date(p.fecha_inicio + 'T00:00:00') : null;
      const fin = p.fecha_fin ? new Date(p.fecha_fin + 'T23:59:59') : null;
      return !!(ini && fin && ref >= ini && ref <= fin);
    });
    setPeriodoGuardada((abierto || periodos[0]).periodo);
  }, [periodos, periodoGuardada]);

  useEffect(() => {
    if (periodoGuardada) cargarGuardada(periodoGuardada);
  }, [periodoGuardada, cargarGuardada]);

  const porId = new Map(materias.map((m) => [m.id_materia, m]));
  const seleccionadas = [...carrito].map((id) => porId.get(id)).filter(Boolean) as MateriaDisponible[];
  const totalCreditos = seleccionadas.reduce((s, m) => s + m.creditos, 0);
  const enRango = totalCreditos >= MIN_CREDITOS && totalCreditos <= MAX_CREDITOS;

  const semestres = [...new Set(materias.map((m) => m.semestre))].sort((a, b) => a - b);

  const toggleMateria = (id: string) => {
    const m = porId.get(id);
    if (!m || m.bloqueada) return;
    // Sin cupos en el periodo en curso: no se puede agregar (misma regla del backend)
    if (!carrito.has(id) && (m.cupos_restantes ?? 1) <= 0) {
      setAviso(`'${m.nombre_curso}' no tiene cupos disponibles en el periodo en curso.`);
      return;
    }
    // Aviso previo de cruce (informativo; la validacion dura vive en la actualizacion)
    if (!carrito.has(id)) {
      const seleccion = [...carrito].map((x) => porId.get(x)).filter(Boolean) as MateriaDisponible[];
      if (seleccion.some((s) => hayCruce(s, m))) {
        setAviso(`Cruce de horario: ${m.nombre_curso} choca con una materia del carrito.`);
        return;
      }
    }
    // Actualizacion funcional: dos clics rapidos no se pisan entre si
    setCarrito((prev) => {
      if (prev.has(id)) {
        const nuevas = new Set(prev);
        nuevas.delete(id);
        return nuevas;
      }
      const seleccion = [...prev].map((x) => porId.get(x)).filter(Boolean) as MateriaDisponible[];
      if (seleccion.some((s) => hayCruce(s, m))) return prev;
      const nuevas = new Set(prev);
      nuevas.add(id);
      return nuevas;
    });
    setAviso('');
  };

  // ====== Drag & Drop ======
  const handleDragStart = (e: React.DragEvent<HTMLButtonElement>, id: string) => {
    const m = porId.get(id);
    if (!m || m.bloqueada) { e.preventDefault(); return; }
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'copy';
    setArrastrando(true);
  };

  const handleDragEnd = () => { setArrastrando(false); setSobreCarrito(false); };

  const handleDropEnCarrito = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setSobreCarrito(false);
    setArrastrando(false);
    const id = e.dataTransfer.getData('text/plain');
    if (id) toggleMateria(id);
  };

  const handleDragOverCarrito = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setSobreCarrito(true);
  };

  const handleDragLeaveCarrito = () => setSobreCarrito(false);

  const confirmar = async () => {
    if (!periodoAbierto || !enRango || seleccionadas.length === 0) return;
    setConfirmando(true);
    setAviso('');
    try {
      const res = await post<MatriculaLoteRespuesta>(
        '/matriculas/lote',
        {
          cedula,
          periodo: periodoAbierto.periodo,
          id_materias: seleccionadas.map((m) => m.id_materia),
        },
        true,
        30000,
      );
      setAviso(
        `Matrícula confirmada: ${res.matriculas.length} materias, ${res.total_creditos} créditos. Radicado: ${res.radicado}.`,
      );
      setCarrito(new Set());
      await cargar();
      await cargarGuardada(periodoGuardada);
    } catch (err) {
      setAviso(err instanceof ApiError ? err.message : 'No se pudo confirmar la matrícula.');
    } finally {
      setConfirmando(false);
    }
  };

  const metaGuardada = periodos.find((p) => p.periodo === periodoGuardada);
  const noEmpezado = !!(metaGuardada?.fecha_inicio && hoy < new Date(metaGuardada.fecha_inicio + 'T00:00:00'));
  const materiasGuardadas = guardada?.materias || [];
  const idsGuardadas = materiasGuardadas.map((m) => m.id_materia);
  const agregables = materias.filter((m) => !idsGuardadas.includes(m.id_materia) && !m.bloqueada);

  const guardarMaterias = async (nuevasIds: string[], msgOk: string) => {
    const anchor = materiasGuardadas[0]?.id_matricula;
    if (!anchor) return;
    setAviso('');
    try {
      const res = await put<{ total_creditos: number; materias: unknown[] }>(
        `/matriculas/${encodeURIComponent(anchor)}`,
        { id_materias: nuevasIds },
      );
      setAviso(`${msgOk}: ${res.materias.length} materias, ${res.total_creditos} créditos.`);
      await cargarGuardada(periodoGuardada);
      await cargar();
    } catch (err) {
      setAviso(err instanceof Error ? err.message : 'No se pudo actualizar la matrícula.');
    }
  };

  const eliminarMatricula = async () => {
    setAviso('');
    try {
      for (const m of materiasGuardadas) {
        await del(`/matriculas/${encodeURIComponent(m.id_matricula)}`);
      }
      setAviso('Matrícula eliminada del periodo.');
      await cargarGuardada(periodoGuardada);
      await cargar();
    } catch (err) {
      setAviso(err instanceof Error ? err.message : 'No se pudo eliminar la matrícula.');
    }
  };

  if (cargando) {
    return (
      <>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="stat-card skeleton" style={{ minHeight: 200 }} />
        ))}
      </>
    );
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      {aviso && <p className="login-error" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)', color: 'var(--teal)' }}>{aviso}</p>}

      {/* Mi matricula del periodo (guardada) */}
      <div className="stat-card" style={{ gap: 14 }}>
        <div className="registro-header">
          <div>
            <h3 className="section-title" style={{ fontSize: 17 }}>Mi matrícula del periodo</h3>
            <p className="section-sub">
              {materiasGuardadas.length > 0
                ? `${materiasGuardadas.length} materias · ${materiasGuardadas.reduce((s, m) => s + m.creditos, 0)} créditos · ${noEmpezado ? 'el periodo aún no comienza: puedes editarla' : 'periodo en curso, solo lectura'}`
                : 'No tienes matrícula registrada en este periodo.'}
            </p>
          </div>
          <label className="registro-select">
            <span>Periodo</span>
            <select
              value={periodoGuardada}
              onChange={(e) => setPeriodoGuardada(e.target.value)}
              className="input-field"
              style={{ width: 150 }}
            >
              {periodos.map((p) => <option key={p.periodo} value={p.periodo}>{p.periodo}</option>)}
            </select>
          </label>
        </div>

        {materiasGuardadas.length > 0 && (
          <div className="materias-grid">
            {materiasGuardadas.map((m) => (
              <div key={m.id_matricula} className="stat-card materia-mini" style={{ background: 'var(--bg-3)' }}>
                <div className="materia-mini-top">
                  <span className="chip teal">{m.id_materia}</span>
                  <span className="section-sub">{m.creditos} créditos</span>
                </div>
                <div className="materia-mini-nombre">{m.nombre_curso}</div>
                <div className="materia-mini-footer">
                  <span className="chip">{m.estado}</span>
                  {noEmpezado ? (
                    <button
                      className="btn-quitar"
                      style={{ width: 'auto', padding: '4px 10px', fontSize: 11 }}
                      onClick={() => guardarMaterias(idsGuardadas.filter((id) => id !== m.id_materia), `'${m.nombre_curso}' quitada`)}
                    >
                      Quitar
                    </button>
                  ) : (
                    <span className="chip">Solo lectura</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {noEmpezado && materiasGuardadas.length > 0 && (
          <div className="filtros-row" style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
            <label className="registro-select">
              <span>Agregar materia</span>
              <select
                className="input-field"
                style={{ width: 260 }}
                value={materiaAgregar || agregables[0]?.id_materia || ''}
                onChange={(e) => setMateriaAgregar(e.target.value)}
              >
                {agregables.map((m) => (
                  <option key={m.id_materia} value={m.id_materia}>
                    {m.id_materia} · {m.nombre_curso} ({m.creditos} cr)
                  </option>
                ))}
              </select>
            </label>
            <button
              className="btn-primary"
              style={{ padding: '10px 14px', fontSize: 12 }}
              disabled={agregables.length === 0}
              onClick={() => {
                const id = materiaAgregar || agregables[0]?.id_materia;
                if (id) guardarMaterias([...idsGuardadas, id], 'Materia agregada');
              }}
            >
              Agregar
            </button>
            <button
              className="btn-logout"
              style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
              onClick={eliminarMatricula}
            >
              Eliminar matrícula
            </button>
          </div>
        )}
      </div>

      <div className="vista-switch" role="group" aria-label="Vista de materias">
        <button type="button" className={vistaMaterias === 'tablero' ? 'activo' : ''} onClick={() => setVistaMaterias('tablero')}>▦ Tablero</button>
        <button type="button" className={vistaMaterias === 'lista' ? 'activo' : ''} onClick={() => setVistaMaterias('lista')}>☰ Lista</button>
      </div>

      <div className="matricular-layout">
        {vistaMaterias === 'tablero' ? (
        <div className="matricular-tablero">
          {semestres.map((sem) => {
            const lista = materias.filter((m) => m.semestre === sem);
            return (
              <div key={sem} className="semestre-columna">
                <div className="semestre-header">
                  <h3>Semestre {sem}</h3>
                  <span className="chip">{lista.length} {lista.length === 1 ? 'materia' : 'materias'}</span>
                </div>
                <div className="semestre-cards">
                  {lista.map((m) => {
                    const enCarrito = carrito.has(m.id_materia);
                    const cruza = seleccionadas.some((s) => s.id_materia !== m.id_materia && hayCruce(s, m));
                    return (
                      <button
                        key={`${m.id_materia}-${sem}`}
                        className={`materia-card ${enCarrito ? 'en-carrito' : ''} ${m.bloqueada ? 'bloqueada' : ''} ${cruza ? 'cruce' : ''} ${arrastrando && !enCarrito && !m.bloqueada ? 'arrastrable' : ''}`}
                        onClick={() => toggleMateria(m.id_materia)}
                        disabled={m.bloqueada}
                        draggable={!m.bloqueada}
                        onDragStart={(e) => handleDragStart(e, m.id_materia)}
                        onDragEnd={handleDragEnd}
                      >
                        <div className="materia-card-top">
                          <span className="chip teal">{m.id_materia}</span>
                          {m.bloqueada && <span className="chip red">Bloqueada</span>}
                          <span className="materia-creditos">{m.creditos} cr</span>
                        </div>
                        <span className="materia-nombre">{m.nombre_curso}</span>
                        {m.bloqueada && m.requisitos_faltantes.length > 0 && (
                          <span className="materia-requisito">
                            Falta: {m.requisitos_faltantes.map((r) => r.nombre_curso).join(', ')}
                          </span>
                        )}
                        <div className="materia-card-pie">
                          <span className="materia-horario">
                            {m.dia ? `${m.dia} ${String(m.hora_inicio || '').slice(0, 5)}–${String(m.hora_fin || '').slice(0, 5)}` : m.horario || 'Sin horario'}
                          </span>
                          {m.cupos_restantes != null && (
                            <span className={`chip ${m.cupos_restantes <= 0 ? 'red' : ''}`}>
                              {m.cupos_restantes <= 0 ? 'Sin cupos' : `Quedan ${m.cupos_restantes}`}
                            </span>
                          )}
                          {enCarrito && <span className="chip green">En carrito</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        ) : (
          <div className="matricular-lista">
            {materias.map((m) => {
              const enCarrito = carrito.has(m.id_materia);
              const cruza = seleccionadas.some((s) => s.id_materia !== m.id_materia && hayCruce(s, m));
              const horario = m.dia
                ? `${m.dia} ${String(m.hora_inicio || '').slice(0, 5)}–${String(m.hora_fin || '').slice(0, 5)}`
                : m.horario || 'Sin horario';
              return (
                <label
                  key={m.id_materia}
                  className={`carrito-opcion ${enCarrito ? 'elegida' : ''} ${m.bloqueada ? 'bloqueada' : ''} ${cruza ? 'cruce' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={enCarrito}
                    disabled={m.bloqueada}
                    onChange={() => toggleMateria(m.id_materia)}
                  />
                  <span className="carrito-opcion-info">
                    <strong>{m.nombre_curso}</strong>
                    <span className="chips-fila">
                      <span className="chip teal">{m.id_materia}</span>
                      <span className="chip">{m.creditos} créditos</span>
                      <span className={`chip ${m.cupos_restantes != null && m.cupos_restantes <= 0 ? 'red' : ''}`}>
                        {m.cupos_restantes != null ? `Quedan ${m.cupos_restantes} de ${m.cupos} cupos` : `${m.cupos} cupos`}
                      </span>
                      <span className="chip">{horario}</span>
                      <span className="chip">Semestre {m.semestre}</span>
                      <span className="chip">{m.obligatoria ? 'Obligatoria' : 'Electiva'}</span>
                      {m.bloqueada && (
                        <span className="chip red">
                          Bloqueada · Falta: {m.requisitos_faltantes.map((r) => r.nombre_curso).join(', ')}
                        </span>
                      )}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* Carrito lateral */}
        <aside
          className={`carrito-panel ${sobreCarrito ? 'drop-activo' : ''}`}
          onDrop={handleDropEnCarrito}
          onDragOver={handleDragOverCarrito}
          onDragLeave={handleDragLeaveCarrito}
        >
          <div className="carrito-header">
            <h3>Tu carrito</h3>
            <span className={`carrito-total ${enRango ? 'ok' : 'fuera'}`}>
              {totalCreditos} / {MIN_CREDITOS}-{MAX_CREDITOS} cr
            </span>
          </div>
          <div className="carrito-barra">
            <div
              className="carrito-barra-fill"
              style={{
                width: `${Math.min(100, (totalCreditos / MAX_CREDITOS) * 100)}%`,
                background: enRango ? 'var(--success)' : totalCreditos > MAX_CREDITOS ? 'var(--danger)' : 'var(--warning)',
              }}
            />
          </div>
          <div className="carrito-lista">
            {sobreCarrito && (
              <div className="carrito-drop-mensaje">
                Suelta aqui para agregar
              </div>
            )}
            {seleccionadas.length === 0 && !sobreCarrito && (
              <p className="section-sub" style={{ textAlign: 'center', padding: '24px 0' }}>
                Haz clic en una materia para agregarla.
              </p>
            )}
            {seleccionadas.map((m) => (
              <div key={m.id_materia} className="carrito-item">
                <div>
                  <span className="chip teal">{m.id_materia}</span>
                  <span className="carrito-item-nombre">{m.nombre_curso}</span>
                </div>
                <div className="carrito-item-right">
                  <span className="materia-creditos">{m.creditos} cr</span>
                  <button className="btn-quitar" onClick={() => toggleMateria(m.id_materia)}>×</button>
                </div>
              </div>
            ))}
          </div>
          <button
            className="btn-primary"
            style={{ opacity: enRango && periodoAbierto && seleccionadas.length > 0 ? 1 : 0.5 }}
            disabled={!enRango || !periodoAbierto || seleccionadas.length === 0 || confirmando}
            onClick={confirmar}
          >
            {confirmando ? 'Confirmando…' : 'Confirmar matrícula'}
          </button>
          {!periodoAbierto && (
            <p className="section-sub" style={{ textAlign: 'center', marginTop: 8, color: 'var(--warning)' }}>
              No hay un periodo de matrícula abierto.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
