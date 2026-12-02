import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { get, getAuth, post, put, del, ApiError } from '../../api/client';
import type { Facultad, Programa, Materia } from '../../api/types';

interface PlanFila {
  id_programa: string;
  nombre_programa: string;
  id_materia: string;
  nombre_curso: string;
  creditos: number;
  semestre: number;
  obligatoria: boolean;
}

const SEMESTRES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

interface PlanProgramaProps {
  idPrograma: string;
  onVolver: () => void;
}

export default function PlanPrograma({ idPrograma, onVolver }: PlanProgramaProps) {
  const [plan, setPlan] = useState<PlanFila[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [nombrePrograma, setNombrePrograma] = useState(idPrograma);
  const [facultadNueva, setFacultadNueva] = useState('');
  const [materiaNueva, setMateriaNueva] = useState('');
  const [semestreNuevo, setSemestreNuevo] = useState('1');
  const [tipoNuevo, setTipoNuevo] = useState('true');
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [filasPlan, mats, progs, facs] = await Promise.all([
        getAuth<PlanFila[]>(`/programas/${encodeURIComponent(idPrograma)}/plan`),
        get<Materia[]>('/materias/'),
        get<Programa[]>('/programas/'),
        get<Facultad[]>('/facultades/'),
      ]);
      setPlan(filasPlan);
      setMaterias(mats);
      setFacultades(facs);
      const prog = progs.find((p) => p.id_programa === idPrograma);
      if (filasPlan[0]?.nombre_programa) setNombrePrograma(filasPlan[0].nombre_programa);
      else if (prog) setNombrePrograma(prog.nombre_programa);
      setFacultadNueva((prev) => prev || prog?.id_facultad || facs[0]?.id_facultad || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el plan de estudios.');
    } finally {
      setCargando(false);
    }
  }, [idPrograma]);

  useEffect(() => {
    setMateriaNueva('');
    setSemestreNuevo('1');
    setTipoNuevo('true');
    setAviso('');
    cargar();
  }, [cargar]);

  const enPlan = new Set(plan.map((f) => f.id_materia));
  const fuera = materias.filter((m) => !enPlan.has(m.id_materia));
  const disponiblesFac = fuera.filter((m) => m.id_facultad === facultadNueva);

  const cambiarSemestre = async (idMateria: string, semestre: number) => {
    setOcupado(idMateria);
    setError('');
    try {
      await put(`/programas/${encodeURIComponent(idPrograma)}/plan/${encodeURIComponent(idMateria)}`, { semestre });
      setAviso(`Semestre de ${idMateria} actualizado a ${semestre}.`);
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el semestre.');
      await cargar();
    } finally {
      setOcupado('');
    }
  };

  const alternarTipo = async (idMateria: string, obligatoria: boolean) => {
    setOcupado(idMateria);
    setError('');
    try {
      await put(`/programas/${encodeURIComponent(idPrograma)}/plan/${encodeURIComponent(idMateria)}`, { obligatoria });
      setAviso(`${idMateria} ahora es ${obligatoria ? 'obligatoria' : 'electiva'}.`);
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el tipo.');
      await cargar();
    } finally {
      setOcupado('');
    }
  };

  const quitar = async (idMateria: string) => {
    setOcupado(idMateria);
    setError('');
    try {
      await del(`/programas/${encodeURIComponent(idPrograma)}/plan/${encodeURIComponent(idMateria)}`);
      setAviso(`Materia ${idMateria} quitada del plan.`);
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo quitar la materia del plan.');
    } finally {
      setOcupado('');
    }
  };

  const agregar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!materiaNueva) {
      setError('Elige una materia para agregar.');
      return;
    }
    try {
      await post(
        `/programas/${encodeURIComponent(idPrograma)}/plan`,
        { id_materia: materiaNueva, semestre: Number(semestreNuevo), obligatoria: tipoNuevo === 'true' },
        true,
      );
      setAviso(`Materia ${materiaNueva} agregada al plan.`);
      setMateriaNueva('');
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo agregar la materia al plan.');
    }
  };

  const obligatorias = plan.filter((f) => f.obligatoria).length;
  const grupos = SEMESTRES
    .map((n) => ({ n, filas: plan.filter((f) => Number(f.semestre) === n) }))
    .filter((g) => g.filas.length > 0);

  if (cargando) {
    return (
      <>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="stat-card skeleton" style={{ minHeight: 140 }} />
        ))}
      </>
    );
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      {aviso && (
        <p className="login-error" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)', color: 'var(--teal)' }}>
          {aviso}
        </p>
      )}

      <div className="franja-indicadores">
        <span className="indicador-chip">Materias en el plan <b>{plan.length}</b></span>
        <span className="indicador-chip">Obligatorias <b>{obligatorias}</b></span>
        <span className="indicador-chip">Electivas <b>{plan.length - obligatorias}</b></span>
      </div>

      <div className="registro-header">
        <div>
          <h2 className="section-title">Plan de estudios · {nombrePrograma} ({idPrograma})</h2>
          <p className="section-sub">
            Agrupado por semestre. Quitar una materia no afecta matrículas, notas ni tareas ya guardadas.
          </p>
        </div>
        <button className="btn-ghost" onClick={onVolver}>← Volver a Programas</button>
      </div>

      {grupos.length === 0 && (
        <div className="stat-card" style={{ textAlign: 'center', padding: 40 }}>
          <span className="section-sub">
            Este programa aún no tiene materias en su plan. Agrega la primera con el formulario de abajo.
          </span>
        </div>
      )}

      {grupos.map((g) => (
        <section key={g.n} className="plan-grupo">
          <h3 className="section-title" style={{ fontSize: 15 }}>
            Semestre {g.n}
            <span className="chip" style={{ marginLeft: 8 }}>
              {g.filas.length} {g.filas.length === 1 ? 'materia' : 'materias'}
            </span>
          </h3>
          <div className="plan-lista">
            {g.filas.map((f) => (
              <article key={f.id_materia} className="plan-item">
                <div className="plan-info">
                  <strong>{f.nombre_curso}</strong>
                  <span className="chips-fila">
                    <span className="chip teal">{f.id_materia}</span>
                    <span className="chip">{f.creditos} créditos</span>
                    <span className={`chip ${f.obligatoria ? 'green' : ''}`}>
                      {f.obligatoria ? 'Obligatoria' : 'Electiva'}
                    </span>
                  </span>
                </div>
                <div className="plan-acciones">
                  <label className="registro-select">
                    <span>Semestre</span>
                    <select
                      value={f.semestre}
                      disabled={ocupado === f.id_materia}
                      onChange={(e) => cambiarSemestre(f.id_materia, Number(e.target.value))}
                    >
                      {SEMESTRES.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                  <button
                    className="btn-ghost"
                    disabled={ocupado === f.id_materia}
                    onClick={() => alternarTipo(f.id_materia, !f.obligatoria)}
                  >
                    {f.obligatoria ? 'Hacer electiva' : 'Hacer obligatoria'}
                  </button>
                  <button
                    className="btn-quitar"
                    disabled={ocupado === f.id_materia}
                    onClick={() => quitar(f.id_materia)}
                  >
                    Quitar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <form className="stat-card" onSubmit={agregar} style={{ gap: 14 }}>
        <h3 className="section-title" style={{ fontSize: 16 }}>Agregar materia al plan</h3>
        <p className="section-sub">Elige la facultad y solo verás sus materias que aún no están en este plan.</p>
        <div className="filtros-row">
          <label className="registro-select">
            <span>Facultad</span>
            <select
              value={facultadNueva}
              onChange={(e) => {
                setFacultadNueva(e.target.value);
                setMateriaNueva('');
              }}
            >
              {facultades.map((f) => (
                <option key={f.id_facultad} value={f.id_facultad}>{f.id_facultad} · {f.nombre_facultad}</option>
              ))}
            </select>
          </label>
          <label className="registro-select">
            <span>Materia</span>
            <select value={materiaNueva} onChange={(e) => setMateriaNueva(e.target.value)} required>
              {disponiblesFac.length === 0 && <option value="">No hay materias disponibles en esta facultad</option>}
              {disponiblesFac.map((m) => (
                <option key={m.id_materia} value={m.id_materia}>{m.id_materia} · {m.nombre_curso}</option>
              ))}
            </select>
          </label>
          <label className="registro-select">
            <span>Semestre</span>
            <select value={semestreNuevo} onChange={(e) => setSemestreNuevo(e.target.value)}>
              {SEMESTRES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="registro-select">
            <span>Tipo</span>
            <select value={tipoNuevo} onChange={(e) => setTipoNuevo(e.target.value)}>
              <option value="true">Obligatoria</option>
              <option value="false">Electiva</option>
            </select>
          </label>
          <button
            type="submit"
            className="btn-primary"
            style={{ padding: '10px 18px', fontSize: 13 }}
            disabled={!materiaNueva || disponiblesFac.length === 0}
          >
            Agregar al plan
          </button>
        </div>
      </form>
    </>
  );
}
