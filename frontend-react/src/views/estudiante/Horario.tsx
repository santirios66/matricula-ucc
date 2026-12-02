import { Fragment, useEffect, useState, useCallback } from 'react';
import { get, getAuth } from '../../api/client';
import type { Matricula, Materia } from '../../api/types';

interface HorarioProps {
  cedula: string;
}

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const HORA_INICIO = 6;
const HORAS = 16; // de 06:00 a 22:00
const ALTO_HORA = 52; // px por hora (fila de la rejilla)
const ALTO_ENCABEZADO = 34; // px de la fila de dias

const PALETA = [
  '#00d4aa', '#22d3ee', '#a78bfa', '#fbbf24', '#f87171', '#34d399',
  '#e879f9', '#60a5fa', '#f97316', '#4ade80',
];

const minutos = (hora: string | null | undefined): number => {
  if (!hora) return 0;
  const [hh, mm] = String(hora).slice(0, 5).split(':').map(Number);
  return Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : 0;
};

export default function Horario({ cedula }: HorarioProps) {
  const [matriculas, setMatriculas] = useState<Matricula[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [mats, info] = await Promise.all([
        getAuth<Matricula[]>('/matriculas/'),
        get<Materia[]>('/materias/'),
      ]);
      setMatriculas(mats);
      setMaterias(info);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el horario.');
    } finally {
      setCargando(false);
    }
  }, [cedula]);

  useEffect(() => { cargar(); }, [cargar]);

  const porMateria = new Map(materias.map((m) => [m.id_materia, m]));
  // Una materia matriculada en varios periodos se pinta una sola vez
  // (se conserva la matricula del periodo mas reciente)
  const activas = [...matriculas]
    .filter((m) => m.estado === 'Activa')
    .sort((a, b) => String(b.periodo || '').localeCompare(String(a.periodo || '')));
  const vistos = new Set<string>();
  const unicas: typeof activas = [];
  activas.forEach((m) => {
    if (!vistos.has(m.id_materia)) {
      vistos.add(m.id_materia);
      unicas.push(m);
    }
  });
  const conHorario = unicas
    .map((m) => {
      const info = porMateria.get(m.id_materia);
      return info ? { ...info, creditos: m.creditos } : null;
    })
    .filter((m): m is Materia & { creditos: number } =>
      !!m && !!m.dia && !!m.hora_inicio && !!m.hora_fin && DIAS.includes(m.dia));

  const sinHorario = unicas
    .map((m) => porMateria.get(m.id_materia))
    .filter((m): m is Materia => !!m && (!m.dia || !m.hora_inicio || !m.hora_fin));

  // Color estable por materia
  const ids = [...new Set(conHorario.map((m) => m.id_materia))].sort();
  const colorDe = new Map(ids.map((id, i) => [id, PALETA[i % PALETA.length]]));

  if (cargando) {
    return <div className="stat-card skeleton" style={{ minHeight: 320 }} />;
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}

      <div className="registro-header">
        <div>
          <h2 className="section-title">Mi horario</h2>
          <p className="section-sub">
            {conHorario.length > 0
              ? `${conHorario.length} ${conHorario.length === 1 ? 'materia' : 'materias'} con horario · ${conHorario.reduce((s, m) => s + m.creditos, 0)} créditos`
              : 'Aún no tienes materias con horario asignado.'}
          </p>
        </div>
      </div>

      <div className="stat-card" style={{ padding: 16, overflowX: 'auto' }}>
        <div
          className="horario-grid"
          style={{
            gridTemplateColumns: `56px repeat(${DIAS.length}, minmax(110px, 1fr))`,
            gridTemplateRows: `${ALTO_ENCABEZADO}px repeat(${HORAS}, ${ALTO_HORA}px)`,
          }}
        >
          {/* Encabezado de dias (fila 1) */}
          <div className="horario-esquina" />
          {DIAS_CORTOS.map((d) => (
            <div key={d} className="horario-dia">{d}</div>
          ))}

          {/* Rejilla: por cada hora, su etiqueta + una celda por dia (7 por fila) */}
          {Array.from({ length: HORAS }, (_, i) => HORA_INICIO + i).map((h) => (
            <Fragment key={`fila-${h}`}>
              <div className="horario-hora">{String(h).padStart(2, '0')}:00</div>
              {DIAS.map((dia, col) => (
                <div
                  key={`${h}-${dia}`}
                  className="horario-celda"
                  style={col === DIAS.length - 1 ? { borderRight: '1px solid var(--border)' } : undefined}
                />
              ))}
            </Fragment>
          ))}

          {/* Bloques de materias, posicionados sobre la rejilla */}
          {conHorario.map((m) => {
            const colDia = DIAS.indexOf(m.dia as string);
            const inicio = minutos(m.hora_inicio);
            const fin = minutos(m.hora_fin);
            const top = ALTO_ENCABEZADO + ((inicio - HORA_INICIO * 60) / 60) * ALTO_HORA + 2;
            const alto = Math.max(26, ((fin - inicio) / 60) * ALTO_HORA - 4);
            const color = colorDe.get(m.id_materia) || 'var(--teal)';
            return (
              <div
                key={m.id_materia}
                className="horario-bloque"
                style={{
                  left: `calc(56px + (100% - 56px) * ${colDia} / ${DIAS.length} + 3px)`,
                  width: `calc((100% - 56px) / ${DIAS.length} - 6px)`,
                  top,
                  height: alto,
                  background: `linear-gradient(135deg, ${color}33, ${color}55)`,
                  borderColor: `${color}99`,
                }}
                title={`${m.nombre_curso} · ${m.dia} ${String(m.hora_inicio).slice(0, 5)}–${String(m.hora_fin).slice(0, 5)}`}
              >
                <strong>{m.nombre_curso}</strong>
                <span>{m.id_materia} · {String(m.hora_inicio).slice(0, 5)}–{String(m.hora_fin).slice(0, 5)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {sinHorario.length > 0 && (
        <div className="stat-card" style={{ gap: 8 }}>
          <span className="stat-label">Materias sin horario asignado</span>
          <div className="chips-fila">
            {sinHorario.map((m) => (
              <span key={m.id_materia} className="chip">{m.id_materia} · {m.nombre_curso}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
