import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export default function Supervisor({ proyecto, volverAProyectos }: any) {
  const [materiales, setMateriales] = useState<any[]>([]);
  const [soloDiferencias, setSoloDiferencias] = useState(false);
  const [seleccionados, setSeleccionados] = useState<number[]>([]);

  useEffect(() => {
    cargarMateriales();
  }, []);

  const cargarMateriales = async () => {
    const { data, error } = await supabase
      .from("vw_materiales_supervisor")
      .select("*")
      .eq("proyecto_codigo", proyecto.codigo)
      .order("ubicacion");

    if (!error) {
      setMateriales(data || []);
    }
  };
  const total = materiales.length;

  const diferencias = materiales.filter(
    (m) => Number((m.conteo_2 ?? m.conteo_fisico) - m.stock_sistema) !== 0
  ).length;

  const reconteo = materiales.filter((m) => m.requiere_reconteo).length;

  const correctos = total - diferencias;
  const cerrarInventario = async () => {
    if (proyecto.estado === "CERRADO") {
      alert("Este inventario ya está cerrado.");
      return;
    }
    const pendientes = materiales.filter((m) => {
      const conteoFinal = m.requiere_reconteo ? m.conteo_2 : m.conteo_fisico;

      return conteoFinal === null || conteoFinal === undefined;
    });

    if (pendientes.length > 0) {
      alert(
        `❌ No puede cerrar el inventario.\n\nHay ${pendientes.length} materiales pendientes de conteo.`
      );
      return;
    }

    if (
      !window.confirm("¿Está seguro de cerrar definitivamente este inventario?")
    )
      return;

    const { error } = await supabase
      .from("proyectos")
      .update({
        estado: "CERRADO",
      })
      .eq("codigo", proyecto.codigo);

    if (error) {
      alert(error.message);
      return;
    }

    alert("✅ Inventario cerrado correctamente.");

    volverAProyectos();
  };

  const seleccionarDiferencias = () => {
    setSeleccionados(
      materiales.filter((m) => Number(m.diferencia) !== 0).map((m) => m.id)
    );
  };

  const enviarReconteo = async () => {
    if (proyecto.estado === "RECONTEO") {
      alert("⚠️ Este inventario ya fue enviado a reconteo.");
      return;
    }
    if (seleccionados.length === 0) {
      alert("Seleccione al menos un material.");
      return;
    }

    // Limpia marcas anteriores
    await supabase
      .from("materiales")
      .update({ requiere_reconteo: false })
      .eq("proyecto_codigo", proyecto.codigo);

    // Marca solo los seleccionados
    const { error } = await supabase
      .from("materiales")
      .update({
        requiere_reconteo: true,
      })
      .in("id", seleccionados);

    if (error) {
      alert(error.message);
      return;
    }

    const diferencias = materiales.filter(
      (m) => Number((m.conteo_2 ?? m.conteo_fisico) - m.stock_sistema) !== 0
    );

    if (diferencias.length === 0) {
      alert("No existen diferencias.");
      return;
    }
    if (
      !window.confirm(
        `Se enviarán ${seleccionados.length} materiales a reconteo.\n\n¿Desea continuar?`
      )
    ) {
      return;
    }
    const { error: errorProyecto } = await supabase
      .from("proyectos")
      .update({
        estado: "RECONTEO",
      })
      .eq("codigo", proyecto.codigo);

    if (errorProyecto) {
      alert(errorProyecto.message);
      return;
    }

    alert("✅ Materiales enviados a reconteo.");

    cargarMateriales();
  };

  return (
    <div
      style={{
        padding: 20,
        minHeight: "100vh",
        background: "#f4f6f8",
      }}
    >
      <h1>🧑‍💼 Supervisor</h1>
      {proyecto.estado === "CERRADO" && (
        <div
          style={{
            background: "#d4edda",
            color: "#155724",
            padding: "15px",
            borderRadius: "8px",
            marginBottom: "20px",
            border: "1px solid #c3e6cb",
            fontWeight: "bold",
            textAlign: "center",
          }}
        >
          ✅ INVENTARIO CERRADO
          <br />
          Este inventario ya fue aprobado y solo está disponible para consulta.
        </div>
      )}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
          gap: 15,
          marginBottom: 25,
        }}
      >
        <div style={card("#1976d2")}>
          <h2>{total}</h2>
          <small>Total Materiales</small>
        </div>

        <div style={card("#2e7d32")}>
          <h2>{correctos}</h2>
          <small>Correctos</small>
        </div>

        <div style={card("#d32f2f")}>
          <h2>{diferencias}</h2>
          <small>Diferencias</small>
        </div>

        <div style={card("#ff9800")}>
          <h2>{reconteo}</h2>
          <small>En Reconteo</small>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 10,
          marginBottom: 20,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <label>
          <input
            type="checkbox"
            checked={soloDiferencias}
            onChange={(e) => setSoloDiferencias(e.target.checked)}
          />{" "}
          Solo diferencias
        </label>

        <button
          disabled={proyecto.estado === "CERRADO"}
          onClick={seleccionarDiferencias}
          style={{
            background: proyecto.estado === "CERRADO" ? "#9e9e9e" : "#1976d2",
            color: "white",
            border: "none",
            padding: "8px 14px",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          📌 Seleccionar diferencias
        </button>
        <button
          onClick={async () => {
            await cargarMateriales();
            alert("✅ Información actualizada");
          }}
          style={{
            background: "#1976d2",
            color: "white",
            border: "none",
            padding: "8px 14px",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          🔄 Actualizar
        </button>
        <button
          disabled={proyecto.estado === "CERRADO"}
          onClick={() => setSeleccionados(materiales.map((m) => m.id))}
          style={{
            background: proyecto.estado === "CERRADO" ? "#9e9e9e" : "#2e7d32",
            color: "white",
            border: "none",
            padding: "8px 14px",
            borderRadius: 6,
            cursor: proyecto.estado === "CERRADO" ? "not-allowed" : "pointer",
            opacity: proyecto.estado === "CERRADO" ? 0.7 : 1,
          }}
        >
          ☑ Seleccionar todas
        </button>

        <button
          disabled={proyecto.estado === "CERRADO"}
          onClick={() => setSeleccionados([])}
          style={{
            background: proyecto.estado === "CERRADO" ? "#9e9e9e" : "#757575",
            color: "white",
            border: "none",
            padding: "8px 14px",
            borderRadius: 6,
            cursor: proyecto.estado === "CERRADO" ? "not-allowed" : "pointer",
            opacity: proyecto.estado === "CERRADO" ? 0.7 : 1,
          }}
        >
          ☐ Limpiar
        </button>
        <button
          disabled={
            proyecto.estado === "RECONTEO" || proyecto.estado === "CERRADO"
          }
          onClick={enviarReconteo}
          style={{
            background:
              proyecto.estado === "RECONTEO" || proyecto.estado === "CERRADO"
                ? "#9e9e9e"
                : "#ff9800",
            color: "white",
            border: "none",
            padding: "8px 14px",
            borderRadius: 6,
            cursor:
              proyecto.estado === "RECONTEO" || proyecto.estado === "CERRADO"
                ? "not-allowed"
                : "pointer",
            opacity:
              proyecto.estado === "RECONTEO" || proyecto.estado === "CERRADO"
                ? 0.7
                : 1,
          }}
        >
          {proyecto.estado === "RECONTEO"
            ? "✅ Reconteo Enviado"
            : "🔄 Enviar a Reconteo"}
        </button>

        <button
          disabled={proyecto.estado === "CERRADO"}
          onClick={cerrarInventario}
          style={{
            background: proyecto.estado === "CERRADO" ? "#9e9e9e" : "#d32f2f",
            color: "white",
            border: "none",
            padding: "8px 14px",
            borderRadius: 6,
            cursor: proyecto.estado === "CERRADO" ? "not-allowed" : "pointer",
            opacity: proyecto.estado === "CERRADO" ? 0.7 : 1,
          }}
        >
          {proyecto.estado === "CERRADO"
            ? "🔒 Inventario Cerrado"
            : "🔒 Cerrar Inventario"}
        </button>
      </div>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          background: "white",
        }}
      >
        <thead
          style={{
            background: "#006400",
            color: "white",
          }}
        >
          <tr>
            <th></th>
            <th>Código</th>
            <th>Descripción</th>
            <th>Ubicación</th>
            <th>Sistema</th>
            <th>Conteo 1</th>
            <th>Conteo 2</th>
            <th>Dif. Final</th>
            <th>Costo</th>
            <th>Impacto</th>
            <th>Obs.</th>
          </tr>
        </thead>

        <tbody>
          {materiales
            .filter((m) => !soloDiferencias || Number(m.diferencia) !== 0)
            .map((m) => (
              <tr key={m.id}>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    disabled={proyecto.estado === "CERRADO"}
                    checked={seleccionados.includes(m.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSeleccionados([...seleccionados, m.id]);
                      } else {
                        setSeleccionados(
                          seleccionados.filter((id) => id !== m.id)
                        );
                      }
                    }}
                  />
                </td>

                <td>{m.codigo_material}</td>

                <td>{m.descripcion}</td>

                <td>{m.ubicacion}</td>

                <td style={{ textAlign: "center" }}>{m.stock_sistema}</td>
                <td
                  style={{
                    textAlign: "center",
                    minWidth: "100px",
                  }}
                >
                  <div style={{ fontWeight: "bold", fontSize: "16px" }}>
                    {m.conteo_fisico ?? "-"}
                  </div>

                  {m.usuario_conteo && (
                    <>
                      <div style={{ fontSize: "11px", color: "#555" }}>
                        👤 {m.usuario_conteo.split(" ")[0]}
                      </div>

                      <div style={{ fontSize: "10px", color: "#888" }}>
                        🕒{" "}
                        {new Date(m.fecha_conteo).toLocaleTimeString("es-PE", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </>
                  )}
                </td>

                <td
                  style={{
                    textAlign: "center",
                    minWidth: "100px",
                  }}
                >
                  <div style={{ fontWeight: "bold", fontSize: "16px" }}>
                    {m.conteo_2 ?? "-"}
                  </div>

                  {m.usuario_reconteo && (
                    <>
                      <div style={{ fontSize: "11px", color: "#555" }}>
                        👤 {m.usuario_reconteo.split(" ")[0]}
                      </div>

                      <div style={{ fontSize: "10px", color: "#888" }}>
                        🕒{" "}
                        {new Date(m.fecha_reconteo).toLocaleTimeString(
                          "es-PE",
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </div>
                    </>
                  )}
                </td>

                <td
                  style={{
                    textAlign: "center",
                    fontWeight: "bold",
                    color:
                      Number(
                        (m.conteo_2 ?? m.conteo_fisico) - m.stock_sistema
                      ) === 0
                        ? "green"
                        : "red",
                  }}
                >
                  {Number((m.conteo_2 ?? m.conteo_fisico) - m.stock_sistema)}
                </td>

                <td style={{ textAlign: "right" }}>
                  {Number(m.costo || 0).toFixed(2)}
                </td>

                <td
                  style={{
                    textAlign: "right",
                    fontWeight: "bold",
                    color: Number(m.costo_diferencia) >= 0 ? "green" : "red",
                  }}
                >
                  {Number(m.costo_diferencia || 0).toFixed(2)}
                </td>

                <td>{m.observacion || "-"}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
const card = (color: string) => ({
  background: color,
  color: "white",
  borderRadius: 12,
  padding: 20,
  textAlign: "center" as const,
  boxShadow: "0 4px 12px rgba(0,0,0,.20)",
});
