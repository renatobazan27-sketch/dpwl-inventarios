import { supabase } from "./utils/supabase";
import MisInventarios from "./pages/MisInventarios";
import Bienvenida from "./pages/Bienvenida";
import Login from "./pages/Login";
import "./styles.css";
import { useState, useEffect } from "react";
import Ciclico from "./pages/Ciclico";
import Supervisor from "./pages/Supervisor";
import Barrido from "./pages/Barrido";
import Precios from "./pages/Precios";
import { leerExcel } from "./utils/excel";

export default function App() {
  const [pantalla, setPantalla] = useState("proyectos");
  const [usuarioActual, setUsuarioActual] = useState<any>(null);
  const [mostrarBienvenida, setMostrarBienvenida] = useState(false);
  const [proyectoSeleccionado, setProyectoSeleccionado] = useState<any>(null);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [proyectos, setProyectos] = useState<any[]>([]);
  const [buscarProyecto, setBuscarProyecto] = useState("");
  const [buscarMaterial, setBuscarMaterial] = useState("");
  const [codigosMaterial, setCodigosMaterial] = useState<string[]>([]);
  const [filtroAlmacen, setFiltroAlmacen] = useState("TODOS");
  const [filtroEstado, setFiltroEstado] = useState("TODOS");
  const [filtroResponsable, setFiltroResponsable] = useState("TODOS");
  const [almacen, setAlmacen] = useState("");
  const [tipo, setTipo] = useState("CICLICO");
  const [fecha, setFecha] = useState("");
  const [responsable, setResponsable] = useState("");
  const [archivoExcel, setArchivoExcel] = useState<any>(null);
  const [creandoProyecto, setCreandoProyecto] = useState(false);

  const cargarProyectos = async () => {
    const { data, error } = await supabase
      .from("vw_resumen_inventarios")
      .select("*")
      .order("fecha", { ascending: false });

    if (error) {
      console.log(error);
      console.log(usuarioActual);
      return;
    }

    setProyectos(data || []);
  };

  useEffect(() => {
    cargarProyectos();
  }, []);
  useEffect(() => {
    const buscarEnMateriales = async () => {
      if (buscarMaterial.trim() === "") {
        setCodigosMaterial([]);
        return;
      }

      const { data, error } = await supabase
        .from("materiales")
        .select("proyecto_codigo")
        .or(
          `codigo_material.ilike.%${buscarMaterial}%,descripcion.ilike.%${buscarMaterial}%,ubicacion.ilike.%${buscarMaterial}%`
        );

      if (error) {
        console.log(error);
        return;
      }

      const codigos = [...new Set(data.map((x: any) => x.proyecto_codigo))];

      setCodigosMaterial(codigos);
    };

    buscarEnMateriales();
  }, [buscarMaterial]);
  const crearProyecto = async () => {
    if (creandoProyecto) return;

    setCreandoProyecto(true);
    if (!almacen) {
      alert("Seleccione almacén");
      setCreandoProyecto(false);
      return;
    }

    if (!fecha) {
      alert("Seleccione fecha");
      setCreandoProyecto(false);
      return;
    }

    if (!responsable) {
      alert("Ingrese responsable");
      setCreandoProyecto(false);
      return;
    }
    if (!archivoExcel) {
      alert("Seleccione archivo Excel");
      setCreandoProyecto(false);
      return;
    }
    const prefijo = tipo === "CICLICO" ? "CI" : "BA";

    const fechaCodigo = fecha.replaceAll("-", "");

    const codigoProyecto = `DPWL-${prefijo}-${almacen}-${fechaCodigo}`;

    const datos = await leerExcel(archivoExcel);

    console.log(datos);
    console.log(datos[0]);
    // Verificar si ya existe un inventario con el mismo código
    const { data: proyectoExiste, error: errorExiste } = await supabase
      .from("proyectos")
      .select("id")
      .eq("codigo", codigoProyecto)
      .maybeSingle();

    if (errorExiste) {
      alert(errorExiste.message);
      setCreandoProyecto(false);
      return;
    }

    if (proyectoExiste) {
      alert("⚠️ Ya existe un inventario con ese código.");
      setCreandoProyecto(false);
      return;
    }
    const { error } = await supabase.from("proyectos").insert([
      {
        codigo: codigoProyecto,
        almacen: almacen,
        tipo: tipo,
        responsable: responsable,
        estado: "EN PROCESO",
        fecha: fecha,
        archivo: archivoExcel?.name || "",
      },
    ]);
    if (error) {
      alert(error.message);
      return;
    }
    console.log("ALMACEN:", almacen);
    console.log("CODIGO:", codigoProyecto);
    console.log("RESPONSABLE:", responsable);
    const materialesSupabase = datos.map((item: any) => ({
      proyecto_codigo: codigoProyecto,
      almacen: item.almacen || almacen,
      codigo_material: item.itemnum || "",
      descripcion: item.description || "",
      unidad: item.unidad_medida || item.issueunit || "",
      ubicacion: item.binlocator || item.binnum || "",
      stock_sistema: Number(item.cantidad || item.curbal || 0),

      conteo_fisico: null,
      conteo_2: null,
      diferencia: null,
      requiere_reconteo: false,
    }));

    const { error: errorMateriales } = await supabase
      .from("materiales")
      .insert(materialesSupabase);

    if (errorMateriales) {
      alert(errorMateriales.message);
      return;
    }

    // setProyectos([...proyectos, nuevo]);

    await cargarProyectos();
    setAlmacen("");
    setTipo("CICLICO");
    setFecha("");
    setResponsable("");
    setMostrarFormulario(false);
    setArchivoExcel(null);
    setCreandoProyecto(false);
  };
  const eliminarProyecto = async (id: any, codigo: string) => {
    if (!window.confirm("Eliminar proyecto")) return;

    const { error: errorMateriales } = await supabase
      .from("materiales")
      .delete()
      .eq("proyecto_codigo", codigo);

    if (errorMateriales) {
      alert(errorMateriales.message);
      return;
    }

    const { error } = await supabase
      .from("proyectos")
      .delete()
      .eq("codigo", codigo);

    if (error) {
      alert(error.message);
      return;
    }

    setProyectos(proyectos.filter((p) => p.codigo !== codigo));
  };
  const proyectosFiltrados = proyectos.filter((p) => {
    return (
      (buscarProyecto === "" ||
        p.codigo.toLowerCase().includes(buscarProyecto.toLowerCase())) &&
      (buscarMaterial === "" || codigosMaterial.includes(p.codigo)) &&
      (filtroAlmacen === "TODOS" || p.almacen === filtroAlmacen) &&
      (filtroEstado === "TODOS" || p.estado === filtroEstado)
    );
  });
  if (!usuarioActual) {
    return (
      <Login
        onLogin={(usuario) => {
          setUsuarioActual(usuario);
          setMostrarBienvenida(true);
        }}
      />
    );
  }
  if (mostrarBienvenida) {
    return (
      <Bienvenida
        usuario={usuarioActual}
        onFinalizar={() => setMostrarBienvenida(false)}
      />
    );
  }
  if (usuarioActual?.rol === "INVENTARISTA" && pantalla !== "inventario") {
    return (
      <MisInventarios
        usuario={usuarioActual.nombre}
        abrirInventario={(proyecto) => {
          setProyectoSeleccionado(proyecto);
          setPantalla("inventario");
        }}
      />
    );
  }
  if (pantalla === "inventario") {
    return (
      <div>
        <button
          onClick={() => setPantalla("proyectos")}
          style={{
            margin: 10,
            padding: 8,
          }}
        >
          ⬅ Volver
        </button>

        {proyectoSeleccionado?.tipo === "CICLICO" && (
          <Ciclico proyecto={proyectoSeleccionado} usuario={usuarioActual} />
        )}

        {proyectoSeleccionado?.tipo === "BARRIDO" && <Barrido />}
      </div>
    );
  }
  if (pantalla === "supervisor") {
    return (
      <div>
        <button
          onClick={() => setPantalla("proyectos")}
          style={{
            margin: 10,
            padding: 8,
          }}
        >
          ← Volver
        </button>

        <Supervisor
          proyecto={proyectoSeleccionado}
          volverAProyectos={() => {
            cargarProyectos();
            setPantalla("proyectos");
          }}
        />
      </div>
    );
  }
  if (pantalla === "precios") {
    return <Precios volver={() => setPantalla("proyectos")} />;
  }
  return (
    <div
      style={{
        padding: 20,
        minHeight: "100vh",
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.93), rgba(255,255,255,0.93)), url('https://images.unsplash.com/photo-1553413077-190dd305871c')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <h1
        style={{
          textAlign: "center",
          fontSize: "42px",
          marginBottom: "25px",
        }}
      >
        ⚙️ Proyectos de Inventario
      </h1>

      <p
        style={{
          color: "#444",
          fontSize: "18px",
          marginTop: -10,
          marginBottom: 50,
        }}
      >
        Sistema de Inventarios Cíclicos y Barridos
      </p>
      <p>
        Usuario: {usuarioActual?.nombre}
        <br />
        Rol: {usuarioActual?.rol}
      </p>
      {usuarioActual?.rol === "ADMIN" && (
        <div
          style={{
            display: "flex",
            gap: 10,
            marginBottom: 15,
          }}
        >
          <button
            onClick={() => setMostrarFormulario(!mostrarFormulario)}
            style={{
              background: "#008000",
              color: "white",
              padding: "12px 18px",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            ➕ Nuevo Proyecto
          </button>

          <button
            onClick={cargarProyectos}
            style={{
              background: "#1976d2",
              color: "white",
              padding: "12px 18px",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            🔄 Actualizar Lista
          </button>

          <button
            onClick={() => setPantalla("precios")}
            style={{
              background: "#f59e0b",
              color: "white",
              padding: "12px 18px",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            💰 Precios
          </button>
        </div>
      )}
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        <input
          type="text"
          placeholder="🔍 Buscar Proyecto"
          value={buscarProyecto}
          onChange={(e) => setBuscarProyecto(e.target.value)}
          style={{
            padding: 8,
            width: 220,
          }}
        />

        <input
          type="text"
          placeholder="📦 Buscar Material"
          value={buscarMaterial}
          onChange={(e) => setBuscarMaterial(e.target.value)}
          style={{
            padding: 8,
            width: 220,
          }}
        />

        <select
          value={filtroAlmacen}
          onChange={(e) => setFiltroAlmacen(e.target.value)}
        >
          <option value="TODOS">Todos los almacenes</option>
          <option value="N01">N01</option>
          <option value="N02">N02</option>
          <option value="N03">N03</option>
          <option value="N04">N04</option>
          <option value="N06">N06</option>
        </select>

        <select
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="TODOS">Todos los estados</option>
          <option value="EN PROCESO">En Proceso</option>
          <option value="CONTEO FINALIZADO">Conteo Finalizado</option>
          <option value="RECONTEO">Reconteo</option>
          <option value="CERRADO">Cerrado</option>
        </select>
      </div>
      {mostrarFormulario && (
        <div
          style={{
            marginBottom: 20,
          }}
        >
          <select value={almacen} onChange={(e) => setAlmacen(e.target.value)}>
            <option value="">Seleccionar almacén</option>
            <option value="N01">N01</option>
            <option value="N02">N02</option>
            <option value="N03">N03</option>
            <option value="N04">N04</option>
            <option value="N06">N06</option>
          </select>

          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            style={{
              marginLeft: 10,
            }}
          >
            <option value="CICLICO">Cíclico</option>
            <option value="BARRIDO">Barrido</option>
          </select>

          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            style={{
              marginLeft: 10,
            }}
          />

          <input
            type="text"
            placeholder="Responsable"
            value={responsable}
            onChange={(e) => setResponsable(e.target.value)}
            style={{
              marginLeft: 10,
            }}
          />
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) =>
              setArchivoExcel(e.target.files ? e.target.files[0] : null)
            }
            style={{
              marginLeft: 10,
            }}
          />
          <button
            onClick={crearProyecto}
            disabled={creandoProyecto}
            style={{
              marginLeft: 10,
              background: creandoProyecto ? "#999" : "#008000",
              color: "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: 5,
              cursor: creandoProyecto ? "not-allowed" : "pointer",
            }}
          >
            {creandoProyecto ? "⏳ Creando proyecto..." : "💾 Guardar Proyecto"}
          </button>
        </div>
      )}
      <table
        border={1}
        cellPadding={10}
        style={{
          width: "100%",
          borderCollapse: "collapse",
        }}
      >
        <thead
          style={{
            background: "green",
            color: "white",
          }}
        >
          <tr>
            <th>Código</th>
            <th>Almacén</th>
            <th>Tipo</th>
            <th>Responsable</th>
            <th>Status</th>
            <th>Avance</th>
            <th>Fecha</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>
          {proyectosFiltrados.map((p) => (
            <tr key={p.codigo}>
              <td>{p.codigo}</td>
              <td>{p.almacen}</td>
              <td>{p.tipo}</td>
              <td>{p.responsable}</td>
              <td>
                <span
                  style={{
                    display: "inline-block",
                    minWidth: "90px",
                    textAlign: "center",
                    padding: "4px 8px",
                    borderRadius: "12px",
                    fontWeight: "bold",
                    color: "#333",
                    background:
                      p.estado === "EN PROCESO"
                        ? "#d4edda"
                        : p.estado === "PENDIENTE APROBACION"
                        ? "#fff3cd"
                        : p.estado === "CERRADO"
                        ? "#f8d7da"
                        : "transparent",
                  }}
                >
                  {p.estado}
                </span>
              </td>

              <td>
                <div
                  style={{
                    width: "140px",
                    height: "14px",
                    background: "#e5e7eb",
                    borderRadius: "8px",
                    overflow: "hidden",
                    marginBottom: "4px",
                  }}
                >
                  <div
                    style={{
                      width: `${p.porcentaje}%`,
                      height: "100%",
                      background: "#28a745",
                    }}
                  />
                </div>

                <small style={{ fontSize: 10 }}>
                  {p.materiales_contados}/{p.total_materiales} ({p.porcentaje}%)
                </small>
              </td>
              <td>{p.fecha.split("-").reverse().join("/")}</td>

              <td>
                {p.estado === "CERRADO" ? (
                  <button
                    title="Ver Inventario"
                    onClick={() => {
                      setProyectoSeleccionado(p);
                      setPantalla("supervisor");
                    }}
                  >
                    👁️
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setProyectoSeleccionado(p);
                      setPantalla("inventario");
                    }}
                  >
                    ✏️
                  </button>
                )}

                {["CONTEO FINALIZADO", "RECONTEO"].includes(p.estado) && (
                  <button
                    style={{ marginLeft: 5 }}
                    onClick={() => {
                      setProyectoSeleccionado(p);
                      setPantalla("supervisor");
                    }}
                  >
                    🧑‍💼
                  </button>
                )}

                {usuarioActual?.rol === "ADMIN" && (
                  <button
                    onClick={() => {
                      if (
                        p.estado === "CERRADO" &&
                        !window.confirm(
                          "⚠️ Este inventario está CERRADO.\n\n¿Está seguro de eliminarlo definitivamente?"
                        )
                      ) {
                        return;
                      }

                      eliminarProyecto(p.id, p.codigo);
                    }}
                    style={{ marginLeft: 5 }}
                    title="Eliminar inventario"
                  >
                    🗑️
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
