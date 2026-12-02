import { useState, useCallback } from 'react';
import type { Sesion, Rol } from './api/types';
import { post, setSesion, setClaveSesion, clearSesion, downloadArchivo } from './api/client';
import Login from './components/Login';
import RecoverPassword from './components/RecoverPassword';
import CambioClave from './components/CambioClave';
import AsistenteIA from './components/AsistenteIA';
import Resumen from './views/Resumen';
import Matricular from './views/estudiante/Matricular';
import Horario from './views/estudiante/Horario';
import Registro from './views/estudiante/Registro';
import MisNotas from './views/estudiante/MisNotas';
import MisTareas from './views/estudiante/MisTareas';
import ChatMensajes from './components/ChatMensajes';
import IngresarNotas from './views/profesor/IngresarNotas';
import TareasProfesor from './views/profesor/TareasProfesor';
import ReportesProfesor from './views/profesor/ReportesProfesor';
import { CatalogoAdmin, type ModuloKey } from './views/admin/CatalogoAdmin';
import CuentasAdmin from './views/admin/CuentasAdmin';
import PlanPrograma from './views/admin/PlanPrograma';

type Vista = 'login' | 'recuperar' | 'cambio' | 'app';

const MENUS: Record<Rol, { key: string; label: string; icon: string }[]> = {
  Administrador: [
    { key: 'resumen', label: 'Resumen', icon: '◈' },
    { key: 'facultades', label: 'Facultades', icon: '▦' },
    { key: 'programas', label: 'Programas', icon: '▤' },
    { key: 'materias', label: 'Materias', icon: '▥' },
    { key: 'profesores', label: 'Profesores', icon: '♧' },
    { key: 'estudiantes', label: 'Estudiantes', icon: '♙' },
    { key: 'periodos', label: 'Periodos', icon: '⏱' },
    { key: 'cuentas', label: 'Cuentas', icon: '👤' },
  ],
  Estudiante: [
    { key: 'resumen', label: 'Resumen', icon: '◈' },
    { key: 'matricular', label: 'Matricular', icon: '✓' },
    { key: 'horario', label: 'Mi horario', icon: '▦' },
    { key: 'registro', label: 'Registro académico', icon: '◫' },
    { key: 'misnotas', label: 'Mis notas', icon: '✎' },
    { key: 'mistareas', label: 'Mis tareas', icon: '❑' },
    { key: 'docs', label: 'Mis documentos', icon: '⇩' },
  ],
  Profesor: [
    { key: 'resumen', label: 'Resumen', icon: '◈' },
    { key: 'ingresarnotas', label: 'Ingresar notas', icon: '✎' },
    { key: 'tareas', label: 'Tareas', icon: '❑' },
    { key: 'reportes', label: 'Reportes', icon: '⇩' },
  ],
};

export default function App() {
  const [vista, setVista] = useState<Vista>('login');
  const [sesion, setSesionLocal] = useState<Sesion | null>(null);
  const [claveActiva, setClaveActiva] = useState('');
  const [seccion, setSeccion] = useState('resumen');
  // Tema oscuro por defecto; el estado vive solo en memoria (sin localStorage ni cookies)
  const [temaOscuro, setTemaOscuro] = useState(true);
  // Cuenta con clave temporal: exige cambio antes de entrar
  const [pendienteCambio, setPendienteCambio] = useState<{ usuario: string; clave: string } | null>(null);
  // Plan de estudios abierto desde Programas (drill-down del admin)
  const [planPrograma, setPlanPrograma] = useState<string | null>(null);
  // Panel flotante activo: la IA y el chat nunca se abren a la vez
  const [panelAbierto, setPanelAbierto] = useState<'ia' | 'chat' | null>(null);

  const alternarTema = useCallback(() => {
    setTemaOscuro((oscuro) => {
      const nuevoOscuro = !oscuro;
      document.body.classList.toggle('tema-claro', !nuevoOscuro);
      return nuevoOscuro;
    });
  }, []);

  const iniciarSesion = useCallback(async (usuario: string, clave: string) => {
    const s = await post<Sesion>('/auth/login', { usuario, clave });
    if (s.debe_cambiar_clave) {
      setPendienteCambio({ usuario, clave });
      setVista('cambio');
      return;
    }
    setSesion(s);
    setClaveSesion(clave);
    setClaveActiva(clave);
    setSesionLocal(s);
    setVista('app');
    setSeccion('resumen');
  }, []);

  const completarCambio = useCallback(async (claveNueva: string) => {
    if (!pendienteCambio) return;
    // Re-login con la clave nueva: entrega sesion y token frescos
    const s = await post<Sesion>('/auth/login', {
      usuario: pendienteCambio.usuario,
      clave: claveNueva,
    });
    if (s.debe_cambiar_clave) {
      throw new Error('La clave no quedó actualizada. Inténtalo de nuevo.');
    }
    setSesion(s);
    setClaveSesion(claveNueva);
    setClaveActiva(claveNueva);
    setSesionLocal(s);
    setPendienteCambio(null);
    setVista('app');
    setSeccion('resumen');
  }, [pendienteCambio]);

  const cerrarSesion = useCallback(() => {
    clearSesion();
    setClaveActiva('');
    setSesionLocal(null);
    setPendienteCambio(null);
    setPlanPrograma(null);
    setPanelAbierto(null);
    setVista('login');
  }, []);

  const botonTema = (
    <button
      className="btn-tema"
      onClick={alternarTema}
      title={temaOscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      aria-pressed={!temaOscuro}
    >
      <span className="btn-tema-icono" aria-hidden="true">{temaOscuro ? '☀' : '☾'}</span>
      <span>{temaOscuro ? 'Claro' : 'Oscuro'}</span>
    </button>
  );

  if (vista === 'login') {
    return (
      <>
        <Login onLogin={iniciarSesion} onRecover={() => setVista('recuperar')} />
        {botonTema}
      </>
    );
  }

  if (vista === 'recuperar') {
    return (
      <>
        <RecoverPassword onBack={() => setVista('login')} />
        {botonTema}
      </>
    );
  }

  if (vista === 'cambio' && pendienteCambio) {
    return (
      <>
        <CambioClave
          usuario={pendienteCambio.usuario}
          claveActual={pendienteCambio.clave}
          onCompletar={completarCambio}
          onCancelar={() => {
            setPendienteCambio(null);
            setVista('login');
          }}
        />
        {botonTema}
      </>
    );
  }

  if (!sesion) return null;

  const menu = MENUS[sesion.rol] || [];
  const seccionActual = menu.find((m) => m.key === seccion) || menu[0];

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <button
          className="sidebar-brand"
          onClick={() => {
            setPlanPrograma(null);
            setSeccion('resumen');
          }}
          title="Volver al inicio"
        >
          <div className="login-logo" style={{ width: 36, height: 36, fontSize: 16, borderRadius: 10 }}>
            U
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Campus UCC</div>
            <div style={{ fontSize: 9, letterSpacing: 1.5, color: 'var(--text-3)' }}>GESTIÓN ACADÉMICA</div>
          </div>
        </button>
        <p className="sidebar-label">Espacio académico</p>
        <nav className="sidebar-nav">
          {menu.map((item) => (
            <button
              key={item.key}
              className={`sidebar-item ${item.key === seccion ? 'active' : ''}`}
              onClick={() => {
                setPlanPrograma(null);
                setSeccion(item.key);
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <div className="header-left">
            <span className="header-status" aria-hidden="true"></span>
            Portal académico <span style={{ color: 'var(--text-3)' }}>/</span>{' '}
            <b style={{ color: 'var(--text)' }}>{seccionActual?.label}</b>
          </div>
          <div className="header-right">
            <button
              className="btn-tema-cabecera"
              onClick={alternarTema}
              title={temaOscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              aria-label="Cambiar tema"
            >
              <span aria-hidden="true">{temaOscuro ? '☀' : '☾'}</span>
            </button>
            <span className="header-chip">{sesion.rol}</span>
            <span>Hola, <b style={{ color: 'var(--text)' }}>{sesion.usuario}</b></span>
            <button className="btn-logout" onClick={cerrarSesion}>Cerrar sesión</button>
          </div>
        </header>

        <main className="app-content">
          {seccion === 'resumen' && <Resumen rol={sesion.rol} cedula={sesion.id_persona} onNavegar={setSeccion} />}
          {seccion === 'matricular' && sesion.rol === 'Estudiante' && <Matricular cedula={sesion.id_persona!} />}
          {seccion === 'horario' && sesion.rol === 'Estudiante' && <Horario cedula={sesion.id_persona!} />}
          {seccion === 'registro' && sesion.rol === 'Estudiante' && <Registro cedula={sesion.id_persona!} />}
          {seccion === 'misnotas' && sesion.rol === 'Estudiante' && <MisNotas cedula={sesion.id_persona!} />}
          {seccion === 'mistareas' && sesion.rol === 'Estudiante' && <MisTareas cedula={sesion.id_persona!} />}
          {seccion === 'docs' && sesion.rol === 'Estudiante' && (
            <div>
              <h2 className="section-title">Mis documentos</h2>
              <p className="section-sub">Recibo de matrícula y boletín de notas en PDF.</p>
              <div className="acciones-grid" style={{ marginTop: 20 }}>
                <button
                  className="accion-card"
                  onClick={() => downloadArchivo(`/pdf/matricula/${sesion.id_persona}`, `Recibo_Matricula_${sesion.id_persona}.pdf`)}
                >
                  <span className="accion-icon">⇩</span>
                  <span className="accion-texto">Recibo de matrícula</span>
                  <span className="accion-sub">PDF con radicado</span>
                </button>
                <button
                  className="accion-card"
                  onClick={() => downloadArchivo(`/pdf/notas/${sesion.id_persona}`, `Reporte_Notas_${sesion.id_persona}.pdf`)}
                >
                  <span className="accion-icon">⇩</span>
                  <span className="accion-texto">Boletín de notas</span>
                  <span className="accion-sub">PDF completo</span>
                </button>
              </div>
            </div>
          )}
          {seccion === 'ingresarnotas' && sesion.rol === 'Profesor' && <IngresarNotas idProfesor={sesion.id_persona!} />}
          {seccion === 'tareas' && sesion.rol === 'Profesor' && <TareasProfesor idProfesor={sesion.id_persona!} />}
          {seccion === 'reportes' && sesion.rol === 'Profesor' && <ReportesProfesor idProfesor={sesion.id_persona!} />}
          {seccion === 'programas' && sesion.rol === 'Administrador' && planPrograma && (
            <PlanPrograma idPrograma={planPrograma} onVolver={() => setPlanPrograma(null)} />
          )}
          {(['facultades', 'programas', 'materias', 'profesores', 'estudiantes', 'periodos'] as ModuloKey[]).includes(seccion as ModuloKey) &&
            sesion.rol === 'Administrador' && !(seccion === 'programas' && planPrograma) && (
              <CatalogoAdmin modulo={seccion as ModuloKey} onAbrirPlan={setPlanPrograma} />
            )}
          {seccion === 'cuentas' && sesion.rol === 'Administrador' && (
            <CuentasAdmin usuarioAdmin={sesion.usuario} claveAdmin={claveActiva} />
          )}
        </main>

        <footer className="app-footer">
          <span>Matricula UCC v1.0</span>
          <span className="footer-team">
            Desarrollado por <b>Santiago Patino Rios</b> y <b>Jairo Enrique Arboleda Trujillo</b>
          </span>
          <span>Ingenieria de Sistemas · UCC Sede Cali</span>
        </footer>
      </div>
      <AsistenteIA
        abierto={panelAbierto === 'ia'}
        onToggle={() => setPanelAbierto((p) => (p === 'ia' ? null : 'ia'))}
      />
      {(sesion.rol === 'Estudiante' || sesion.rol === 'Profesor' || sesion.rol === 'Administrador') && (
        <ChatMensajes
          rol={sesion.rol}
          idPersona={sesion.id_persona!}
          abierto={panelAbierto === 'chat'}
          onToggle={() => setPanelAbierto((p) => (p === 'chat' ? null : 'chat'))}
        />
      )}
    </div>
  );
}
