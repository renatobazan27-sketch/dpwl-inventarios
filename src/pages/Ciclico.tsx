import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export default function Ciclico({ proyecto, usuario }: any) {
  const [materiales, setMateriales] = useState<any[]>([]);
  const [conteos, setConteos] = useState<any>({});
  const [observaciones, setObservaciones] = useState<any>({});
  const [zonaFiltro, setZonaFiltro] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [guardado, setGuardado] = useState<any>({});
  const [horaGuardado, setHoraGuardado] = useState<Record<number, string>>({});
  const [mostrarObs, setMostrarObs] = useState<any>({});
  const [estadoConexion, setEstadoConexion] = useState(navigator.onLine);
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimaSincronizacion, setUltimaSincronizacion] = useState(
    new Date().toLocaleTimeString()
  );
  const [estadoProyecto, setEstadoProyecto] = useState(proyecto.estado);

  const conteoCerrado = estadoProyecto === "CONTEO FINALIZADO";

  const esReconteo = estadoProyecto === "RECONTEO";

  const totalMateriales = materiales.length;

  const contados = materiales.filter((m) =>
    esReconteo ? m.conteo_2 !== null : m.conteo_fisico !== null
  ).length;

  const pendientes = totalMateriales - contados;

  const porcentaje =
    totalMateriales > 0 ? Math.round((contados / totalMateriales) * 100) : 0;
  useEffect(() => {
    cargarMateriales();
  }, []);

  useEffect(() => {
    const online = () => {
      console.log("🟢 Internet disponible");
      setEstadoConexion(true);
    };

    const offline = () => {
      console.log("🔴 Sin conexión");
      setEstadoConexion(false);
    };

    //window.addEventListener("online", online);
    //  window.addEventListener("offline", offline);

    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);
  useEffect(() => {
    const intervalo = setInterval(async () => {
      const { data } = await supabase
        .from("proyectos")
        .select("estado")
        .eq("codigo", proyecto.codigo)
        .single();

      if (data && data.estado !== estadoProyecto) {
        setEstadoProyecto(data.estado);
        proyecto.estado = data.estado;

        await cargarMateriales();
      }
    }, 15000);

    return () => clearInterval(intervalo);
  }, [estadoProyecto]);
  const cargarMateriales = async () => {
    // const llave = `inventario_${proyecto.codigo}`;
    //  console.log("Proyecto:", proyecto.codigo);

    // 1. Revisar si ya existe una copia local
    //const local = localStorage.getItem(llave);

    //if (local) {
    //console.log("📱 Inventario cargado desde el dispositivo");

    // setMateriales(JSON.parse(local));
    // return;
    // }

    // 2. Si no existe, descargar desde Supabase
    let consulta = supabase
      .from("materiales")
      .select("*")
      .eq("proyecto_codigo", proyecto.codigo);

    if (estadoProyecto === "RECONTEO") {
      consulta = consulta.eq("requiere_reconteo", true);
    }
    const { data, error } = await consulta.order("ubicacion", {
      ascending: true,
    });
    console.log("Estado:", estadoProyecto);

    console.log("Materiales descargados:", data);
    console.log("Cantidad:", data?.length);
    if (error) {
      console.log(error);
      return;
    }

    // 3. Guardar una copia en el dispositivo
    // localStorage.setItem(llave, JSON.stringify(data || []));

    console.log("☁ Inventario descargado y guardado localmente");
    const guardados: any = {};
    const horas: any = {};

    (data || []).forEach((m: any) => {
      const tieneConteo = esReconteo
        ? m.conteo_2 !== null
        : m.conteo_fisico !== null;

      if (tieneConteo) {
        guardados[m.id] = true;

        const fecha = esReconteo ? m.fecha_reconteo : m.fecha_conteo;

        if (fecha) {
          horas[m.id] = new Date(fecha).toLocaleTimeString("es-PE", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          });
        }
      }
    });

    setGuardado(guardados);
    setHoraGuardado(horas);
    setMateriales(data || []);
  };
  const sincronizarMateriales = async () => {
    try {
      setSincronizando(true);

      await cargarMateriales();

      setConteos({});
      setObservaciones({});
      setMostrarObs({});

      setUltimaSincronizacion(new Date().toLocaleTimeString());
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSincronizando(false);
    }
  };
  const validarEstadoProyecto = async () => {
    const { data: proyectoActual, error } = await supabase
      .from("proyectos")
      .select("estado")
      .eq("codigo", proyecto.codigo)
      .single();

    if (error) {
      alert(error.message);
      return false;
    }

    if (proyectoActual.estado !== estadoProyecto) {
      alert(
        `⚠️ El inventario cambió de estado a: ${proyectoActual.estado}\n\nSe actualizará la pantalla.`
      );

      setEstadoProyecto(proyectoActual.estado);

      proyecto.estado = proyectoActual.estado;

      await sincronizarMateriales();

      return false;
    }

    return true;
  };
  const finalizarInventario = async () => {
    const puedeContinuar = await validarEstadoProyecto();

    if (!puedeContinuar) return;

    if (estadoProyecto !== "EN PROCESO" && estadoProyecto !== "RECONTEO") {
      alert("Este inventario ya fue enviado al Supervisor.");
      return;
    }

    if (pendientes > 0) {
      alert(`Aún existen ${pendientes} materiales pendientes`);
      return;
    }

    const mensaje =
      estadoProyecto === "RECONTEO"
        ? "¿Desea finalizar el reconteo y enviarlo nuevamente al Supervisor para su revisión?"
        : "¿Desea finalizar el conteo y enviarlo al Supervisor para su revisión?";

    if (!window.confirm(mensaje)) return;

    const { error } = await supabase
      .from("proyectos")
      .update({
        estado: "CONTEO FINALIZADO",
      })
      .eq("codigo", proyecto.codigo);

    if (error) {
      alert(error.message);
      return;
    }

    setEstadoProyecto("CONTEO FINALIZADO");
    proyecto.estado = "CONTEO FINALIZADO";

    alert(
      estadoProyecto === "RECONTEO"
        ? "✅ Reconteo enviado correctamente al Supervisor."
        : "✅ Conteo enviado correctamente al Supervisor."
    );
  };
  const esMovil = window.innerWidth < 768;
  const zonas = [
    ...new Set(materiales.map((m) => m.ubicacion?.substring(0, 4))),
  ];
  const resumenZonas = zonas.map((zona) => {
    const items = materiales.filter((m) => m.ubicacion?.startsWith(zona));

    const contados = items.filter((m) =>
      esReconteo
        ? m.conteo_2 !== null && m.conteo_2 !== undefined
        : m.conteo_fisico !== null && m.conteo_fisico !== undefined
    ).length;

    return {
      zona,
      total: items.length,
      contados,
    };
  });
  if (esMovil) {
    return (
      <div
        style={{
          padding: 15,
          minHeight: "100vh",
          backgroundColor: "#eef2f5",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "15px",
          }}
        >
          <h2 style={{ margin: 0 }}>
            {esReconteo ? "🔄 Inventario - Reconteo" : "📦 Inventario Cíclico"}
          </h2>

          <button
            onClick={finalizarInventario}
            style={{
              background: "#ff9800",
              color: "white",
              border: "none",
              borderRadius: "8px",
              padding: "10px",
              fontWeight: "bold",
            }}
          >
            {estadoProyecto === "CONTEO FINALIZADO"
              ? "✅ Conteo enviado"
              : estadoProyecto === "RECONTEO"
              ? "🔄 Finalizar Reconteo"
              : estadoProyecto === "CERRADO"
              ? "🔒 Inventario Cerrado"
              : "✅ Finalizar Conteo"}
          </button>
        </div>

        <div
          style={{
            background: "white",
            padding: 10,
            borderRadius: 8,
            marginBottom: 15,
          }}
        >
          <b>Total:</b> {materiales.length}
          <br />
          <b>Contados:</b> {contados}
          <br />
          <b>Pendientes:</b> {pendientes}
        </div>
        <div
          style={{
            marginBottom: 15,
            padding: 10,
            borderRadius: 8,
            background: sincronizando
              ? "#fff3cd"
              : estadoConexion
              ? "#d4edda"
              : "#f8d7da",
            fontWeight: "bold",
          }}
        >
          {"🟢 Conectado a la base de datos"}
          <p
            style={{
              marginTop: 8,
              fontSize: 12,
              color: "#555",
            }}
          >
            Última sincronización: {ultimaSincronizacion || "Nunca"}
          </p>
        </div>
        <div
          style={{
            display: "flex",
            overflowX: "auto",
            gap: "10px",
            marginBottom: "15px",
          }}
        >
          {resumenZonas.map((z) => (
            <div
              key={z.zona}
              style={{
                background: z.contados === z.total ? "#d4edda" : "white",
                padding: "10px",
                borderRadius: "8px",
                minWidth: "90px",
                textAlign: "center",
                border: "1px solid #ddd",
              }}
            >
              <b>{z.zona}</b>
              <br />
              {z.contados}/{z.total}
            </div>
          ))}
        </div>
        <select
          value={zonaFiltro}
          onChange={(e) => setZonaFiltro(e.target.value)}
          style={{
            width: "100%",
            padding: "10px",
            marginBottom: "15px",
          }}
        >
          <option value="">Todas las zonas</option>

          {zonas.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="🔍 Buscar código"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{
            width: "100%",
            padding: "10px",
            marginBottom: "15px",
            borderRadius: "8px",
            border: "1px solid #ccc",
          }}
        />
        {materiales
          .filter(
            (m) =>
              (zonaFiltro === "" || m.ubicacion?.startsWith(zonaFiltro)) &&
              (busqueda === "" ||
                m.codigo_material
                  ?.toLowerCase()
                  .includes(busqueda.toLowerCase()))
          )
          .map((m) => (
            <div
              key={m.id}
              style={{
                background: (
                  esReconteo ? m.conteo_2 !== null : m.conteo_fisico !== null
                )
                  ? "#d4edda"
                  : "white",
                padding: 15,
                borderRadius: 10,
                marginBottom: 15,
                boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
              }}
            >
              <b>Ubicación</b>
              <br />
              {m.ubicacion}
              <br />
              <br />
              <b>Código</b>
              <br />
              {m.codigo_material}
              <br />
              <br />
              <b>Descripción</b>
              <br />
              {m.descripcion}
              <br />
              <br />
              <b>Conteo</b>
              <input
                type="number"
                step="any"
                min="0"
                disabled={conteoCerrado}
                value={
                  conteos[m.id] ??
                  (esReconteo ? m.conteo_2 : m.conteo_fisico) ??
                  ""
                }
                onChange={(e) => {
                  setConteos({
                    ...conteos,
                    [m.id]: e.target.value,
                  });

                  setGuardado((prev: any) => ({
                    ...prev,
                    [m.id]: false,
                  }));
                }}
                style={{
                  width: "100%",
                  padding: "10px",
                  marginTop: "5px",
                  fontSize: "18px",
                }}
              />
              <br />
              <br />
              <button
                onClick={() =>
                  setMostrarObs({
                    ...mostrarObs,
                    [m.id]: !mostrarObs[m.id],
                  })
                }
                style={{
                  marginTop: "10px",
                  marginBottom: "10px",
                  border: "none",
                  background: "none",
                  color: "blue",
                }}
              >
                {mostrarObs[m.id]
                  ? "Ocultar observación"
                  : "+ Agregar observación"}
              </button>
              {mostrarObs[m.id] && (
                <textarea
                  rows={2}
                  value={observaciones[m.id] || ""}
                  onChange={(e) =>
                    setObservaciones({
                      ...observaciones,
                      [m.id]: e.target.value,
                    })
                  }
                  style={{
                    width: "100%",
                    marginTop: "5px",
                    fontSize: "16px",
                  }}
                />
              )}{" "}
              <br />
              <br />
              <button
                onClick={async () => {
                  if (conteoCerrado) {
                    alert("El conteo ya fue cerrado");
                    return;
                  }
                  const puedeContinuar = await validarEstadoProyecto();

                  if (!puedeContinuar) {
                    return;
                  }
                  if (conteos[m.id] === "" || conteos[m.id] === undefined) {
                    alert("Debe ingresar una cantidad.");
                    return;
                  }

                  const valor = conteos[m.id];

                  if (
                    valor === undefined ||
                    valor === null ||
                    String(valor).trim() === ""
                  ) {
                    alert("Debe ingresar una cantidad.");
                    return;
                  }

                  const conteo = parseFloat(String(valor).replace(",", "."));

                  if (isNaN(conteo) || conteo < 0) {
                    alert("Ingrese una cantidad válida.");
                    return;
                  }

                  const diferencia = conteo - Number(m.stock_sistema || 0);

                  const { error } = await supabase
                    .from("materiales")
                    .update(
                      esReconteo
                        ? {
                            conteo_2: conteo,
                            diferencia: diferencia,

                            usuario_reconteo: usuario.nombre,
                            fecha_reconteo: new Date().toISOString(),
                          }
                        : {
                            conteo_fisico: conteo,
                            observacion: observaciones[m.id] || "",
                            diferencia: diferencia,

                            usuario_conteo: usuario.nombre,
                            fecha_conteo: new Date().toISOString(),
                          }
                    )
                    .eq("id", m.id);

                  if (error) {
                    console.log(error);

                    alert(error.message);

                    return;
                  }

                  setGuardado((prev: any) => ({
                    ...prev,
                    [m.id]: true,
                  }));

                  setHoraGuardado((prev) => ({
                    ...prev,
                    [m.id]: new Date().toLocaleTimeString("es-PE", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    }),
                  }));

                  setMateriales((prev) =>
                    prev.map((x) =>
                      x.id === m.id
                        ? {
                            ...x,
                            conteo_fisico: esReconteo
                              ? x.conteo_fisico
                              : conteo,
                            conteo_2: esReconteo ? conteo : x.conteo_2,
                            diferencia: diferencia,
                            observacion: observaciones[m.id] || x.observacion,
                          }
                        : x
                    )
                  );

                  // NO volver a poner el setTimeout

                  // await cargarMateriales();
                }}
              >
                Guardar
              </button>
              {guardado[m.id] && (
                <div
                  style={{
                    marginTop: "10px",
                    background: "#e8f5e9",
                    border: "1px solid #4caf50",
                    borderRadius: "8px",
                    padding: "8px 10px",
                    color: "#2e7d32",
                    fontWeight: "bold",
                  }}
                >
                  ✅ Guardado correctamente
                  <br />
                  <small
                    style={{
                      color: "#555",
                      fontWeight: "normal",
                    }}
                  >
                    🕒 Último guardado: {horaGuardado[m.id]}
                  </small>
                </div>
              )}
            </div>
          ))}
        {estadoProyecto !== "CERRADO" && (
          <button
            onClick={sincronizarMateriales}
            disabled={sincronizando}
            style={{
              position: "fixed",
              bottom: "80px",
              right: "20px",
              width: "65px",
              height: "65px",
              borderRadius: "50%",
              border: "none",
              background: sincronizando ? "#ff9800" : "#1976d2",
              color: "white",
              fontSize: "28px",
              fontWeight: "bold",
              boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
              cursor: "pointer",
              zIndex: 9999,
              transition: "all 0.3s ease",
            }}
            title="Sincronizar"
          >
            {sincronizando ? "⏳" : "☁"}
          </button>
        )}
      </div>
    );
  }
  return (
    <div
      style={{
        padding: 20,
        minHeight: "100vh",
        backgroundColor: "#eef2f5",
      }}
    >
      <h1>{esReconteo ? "🔄 Reconteo" : "📦 Inventario Cíclico"}</h1>
      <div
        style={{
          background: "#f5f5f5",
          padding: "15px",
          borderRadius: "8px",
          marginBottom: "20px",
        }}
      >
        <b>Total materiales:</b> {totalMateriales}
        <br />
        <b>Contados:</b> {contados}
        <br />
        <b>Pendientes:</b> {pendientes}
        <br />
        <br />
        <div
          style={{
            width: "100%",
            background: "#ddd",
            height: "20px",
            borderRadius: "10px",
          }}
        >
          <div
            style={{
              width: `${porcentaje}%`,
              background: "green",
              height: "20px",
              borderRadius: "10px",
            }}
          />
        </div>
        <p>{porcentaje}% completado</p>
      </div>

      <p>Conteo ciego</p>

      <table
        border={1}
        cellPadding={10}
        style={{
          width: "100%",
          backgroundColor: "white",
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr>
            <th>#</th>
            <th>Código</th>
            <th>Descripción</th>
            <th>Ubicación</th>
            <th>Conteo</th>
            <th>Observación</th>
          </tr>
        </thead>

        <tbody>
          {materiales.map((m, index) => (
            <tr key={m.id}>
              <td
                style={{
                  textAlign: "center",
                  fontWeight: "bold",
                  color: "#666",
                }}
              >
                {index + 1}
              </td>
              <td>{m.codigo_material}</td>
              <td
                style={{
                  minWidth: "350px",
                  maxWidth: "350px",
                  wordWrap: "break-word",
                }}
              >
                {m.descripcion}
              </td>
              <td>{m.ubicacion}</td>

              <td>
                <input
                  type="number"
                  step="any"
                  min="0"
                  defaultValue={
                    m.conteo_fisico !== null && m.conteo_fisico !== undefined
                      ? m.conteo_fisico
                      : ""
                  }
                  onBlur={async (e) => {
                    const valor = parseFloat(e.target.value.replace(",", "."));
                    if (e.target.value.trim() === "") {
                      alert("Debe ingresar una cantidad contada.");
                      e.target.focus();
                      return;
                    }
                    const diferencia = valor - Number(m.stock_sistema || 0);
                    console.log(
                      "ID:",
                      m.id,
                      "Stock:",
                      m.stock_sistema,
                      "Conteo:",
                      valor,
                      "Diferencia:",
                      valor - Number(m.stock_sistema || 0)
                    );
                    const { error } = await supabase
                      .from("materiales")
                      .update(
                        esReconteo
                          ? {
                              conteo_2: valor,
                              diferencia: diferencia,

                              usuario_reconteo: usuario.nombre,
                              fecha_reconteo: new Date().toISOString(),
                            }
                          : {
                              conteo_fisico: valor,
                              diferencia: diferencia,

                              usuario_conteo: usuario.nombre,
                              fecha_conteo: new Date().toISOString(),
                            }
                      )
                      .eq("id", m.id);

                    if (error) {
                      alert(error.message);
                      return;
                    }

                    setMateriales((prev) =>
                      prev.map((x) =>
                        x.id === m.id
                          ? {
                              ...x,
                              conteo_fisico: valor,
                              diferencia: diferencia,
                            }
                          : x
                      )
                    );
                  }}
                  style={{
                    width: "120px",
                    textAlign: "center",
                    fontSize: "16px",
                  }}
                />
              </td>

              <td>
                <textarea rows={2} defaultValue={m.observacion || ""} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
