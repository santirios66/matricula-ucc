// ====== Selector visual de horario para materias ======
// Dia con botones, horas tipo reloj, atajos de rangos comunes y barra previa.
// Portado del portal original (frontend/app.js, bloqueHorario).

export interface HorarioValor {
  dia: string;
  hora_inicio: string;
  hora_fin: string;
}

const DIAS: [string, string][] = [
  ['Lunes', 'Lun'], ['Martes', 'Mar'], ['Miércoles', 'Mié'], ['Jueves', 'Jue'],
  ['Viernes', 'Vie'], ['Sábado', 'Sáb'], ['Domingo', 'Dom'],
];

const ATAJOS: [string, string][] = [
  ['06:00', '08:00'], ['08:00', '10:00'], ['10:00', '12:00'],
  ['14:00', '16:00'], ['16:00', '18:00'], ['18:00', '20:00'],
];

export default function BloqueHorario({ valor, onChange }: { valor: HorarioValor; onChange: (nuevo: HorarioValor) => void }) {
  const hi = valor.hora_inicio.slice(0, 5);
  const hf = valor.hora_fin.slice(0, 5);
  const tieneHoras = !!(hi && hf);
  const completo = !!(valor.dia && hi && hf);

  const minutos = (h: string): number => {
    const [hh, mm] = h.split(':').map(Number);
    return Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : 0;
  };
  const durHoras = completo ? (minutos(hf) - minutos(hi)) / 60 : 0;
  const iniPct = completo ? Math.max(0, Math.min(100, ((minutos(hi) - 360) / 960) * 100)) : 0;
  const finPct = completo ? Math.max(0, Math.min(100, ((minutos(hf) - 360) / 960) * 100)) : 0;

  const elegirDia = (dia: string) => {
    const nuevo = valor.dia === dia ? '' : dia;
    // Al elegir dia sin horas se sugiere el bloque 08:00-10:00 (como el portal original)
    if (nuevo && !hi && !hf) {
      onChange({ dia: nuevo, hora_inicio: '08:00', hora_fin: '10:00' });
    } else {
      onChange({ ...valor, dia: nuevo });
    }
  };

  return (
    <div className="horario-card">
      <div className="horario-cab">
        <div>
          <h3 className="section-title" style={{ fontSize: 15 }}>Horario de la materia</h3>
          <p className="section-sub">Elige el día y las horas. Es opcional.</p>
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => onChange({ dia: '', hora_inicio: '', hora_fin: '' })}
        >
          Limpiar
        </button>
      </div>

      <div className="horario-dias" role="group" aria-label="Día de la semana">
        {DIAS.map(([dia, corto]) => (
          <button
            key={dia}
            type="button"
            className={`dia-chip ${valor.dia === dia ? 'activo' : ''}`}
            aria-pressed={valor.dia === dia}
            onClick={() => elegirDia(dia)}
          >
            {corto}
          </button>
        ))}
      </div>

      <div className="horario-horas">
        <label className="hora-campo">
          <span className="hora-etiqueta">Hora inicio</span>
          <input
            type="time"
            step={1800}
            value={hi}
            onChange={(e) => onChange({ ...valor, hora_inicio: e.target.value })}
          />
        </label>
        <span className="hora-flecha" aria-hidden="true">→</span>
        <label className="hora-campo">
          <span className="hora-etiqueta">Hora fin</span>
          <input
            type="time"
            step={1800}
            value={hf}
            onChange={(e) => onChange({ ...valor, hora_fin: e.target.value })}
          />
        </label>
      </div>

      <div className="horario-atajos">
        <span className="section-sub">Atajos</span>
        {ATAJOS.map(([a, b]) => (
          <button
            key={a}
            type="button"
            className="atajo-hora"
            onClick={() => onChange({ ...valor, hora_inicio: a, hora_fin: b })}
          >
            {a}–{b}
          </button>
        ))}
      </div>

      <div className="horario-previa">
        <div className="horario-previa-texto">
          {!valor.dia && !tieneHoras && 'Sin horario asignado (opcional)'}
          {!valor.dia && tieneHoras && 'Elige un día para el horario'}
          {valor.dia && !tieneHoras && 'Completa la hora de inicio y de fin'}
          {completo && (
            <>
              <b>{valor.dia}</b> · {hi} a {hf}
              {durHoras > 0 && <span className="horario-dur"> · {durHoras} h</span>}
            </>
          )}
        </div>
        <div className="horario-linea">
          {completo && (
            <div
              className="horario-rango"
              style={{ left: `${iniPct}%`, width: `${Math.max(0, finPct - iniPct)}%` }}
            />
          )}
        </div>
        <div className="horario-escala" aria-hidden="true">
          <span>06:00</span><span>10:00</span><span>14:00</span><span>18:00</span><span>22:00</span>
        </div>
      </div>
    </div>
  );
}
