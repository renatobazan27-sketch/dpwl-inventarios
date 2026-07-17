import { useState } from "react";
import { useEffect } from "react";
import { supabase } from "../utils/supabase";
import { importarPrecios } from "../utils/importarPrecios";

type Props = {
  volver: () => void;
};

export default function Precios({ volver }: Props) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [importando, setImportando] = useState(false);
  const [avance, setAvance] = useState(0);
  const [total, setTotal] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const [resumen, setResumen] = useState<any>(null);

  const importar = async () => {
    if (!archivo) {
      alert("Seleccione un archivo.");
      return;
    }

    setImportando(true);
    setAvance(0);
    setTotal(0);
    setMensaje("");

    try {
      const cantidad = await importarPrecios(
        archivo,
        (actual, totalRegistros) => {
          setAvance(actual);
          setTotal(totalRegistros);
        }
      );

      setMensaje(
        `✅ ${cantidad.toLocaleString()} materiales importados correctamente.`
      );
      await cargarResumen();
    } catch (e: any) {
      console.error(e);
      alert(e.message);
    }

    setImportando(false);
  };

  const porcentaje = total === 0 ? 0 : Math.round((avance / total) * 100);
  const cargarResumen = async () => {
    const { data } = await supabase
      .from("vw_resumen_precios")
      .select("*")
      .single();

    setResumen(data);
  };

  useEffect(() => {
    cargarResumen();
  }, []);
  return (
    <div
      style={{
        padding: 30,
        minHeight: "100vh",
        backgroundImage:
          "linear-gradient(rgba(255,255,255,.92),rgba(255,255,255,.92)),url('https://images.unsplash.com/photo-1553413077-190dd305871c')",
        backgroundSize: "cover",
      }}
    >
      <button
        onClick={volver}
        style={{
          marginBottom: 20,
        }}
      >
        ⬅ Volver
      </button>

      <h1>💰 Administración de Precios</h1>

      <hr />

      <h3>Cargar archivo ERP</h3>

      <input
        type="file"
        accept=".xlsx,.xls"
        onChange={(e) => setArchivo(e.target.files ? e.target.files[0] : null)}
      />

      <br />
      <br />

      <button
        onClick={importar}
        disabled={importando}
        style={{
          background: "#008000",
          color: "white",
          border: "none",
          padding: "12px 25px",
          borderRadius: 6,
          cursor: "pointer",
          fontWeight: "bold",
        }}
      >
        {importando ? "Importando..." : "📤 Importar Excel"}
      </button>

      <br />
      <br />

      {archivo && (
        <div
          style={{
            background: "#f3f4f6",
            padding: 15,
            borderRadius: 8,
            width: 500,
          }}
        >
          <b>Archivo:</b>
          <br />
          {archivo.name}
        </div>
      )}

      {importando && (
        <>
          <br />
          <div
            style={{
              width: 600,
              height: 28,
              background: "#ddd",
              borderRadius: 10,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${porcentaje}%`,
                height: "100%",
                background: "#22c55e",
                transition: "0.2s",
              }}
            />
          </div>
          <br />
          <b>
            {avance.toLocaleString()} / {total.toLocaleString()}
          </b>
          <br />
          {porcentaje} %
        </>
      )}

      <br />
      <br />

      {mensaje && (
        <div
          style={{
            padding: 15,
            background: "#dcfce7",
            borderRadius: 8,
            fontWeight: "bold",
          }}
        >
          {mensaje}
        </div>
      )}
      {resumen && (
        <>
          <br />
          <hr />

          <h2>📊 Resumen</h2>

          <table
            style={{
              borderCollapse: "collapse",
              width: 700,
              background: "white",
            }}
          >
            <tbody>
              <tr>
                <td>
                  <b>Materiales cargados</b>
                </td>
                <td>{Number(resumen.total_materiales).toLocaleString()}</td>
              </tr>

              <tr>
                <td>
                  <b>Almacenes</b>
                </td>
                <td>{resumen.total_almacenes}</td>
              </tr>

              <tr>
                <td>
                  <b>Archivo</b>
                </td>
                <td>{resumen.archivo}</td>
              </tr>

              <tr>
                <td>
                  <b>Última actualización</b>
                </td>
                <td>
                  {new Date(resumen.ultima_actualizacion).toLocaleString()}
                </td>
              </tr>

              <tr>
                <td>
                  <b>💰 Mayor costo</b>
                </td>
                <td>S/ {Number(resumen.costo_maximo).toLocaleString()}</td>
              </tr>

              <tr>
                <td>
                  <b>Código</b>
                </td>
                <td>{resumen.codigo_maximo}</td>
              </tr>

              <tr>
                <td>
                  <b>Descripción</b>
                </td>
                <td>{resumen.descripcion_maximo}</td>
              </tr>

              <tr>
                <td colSpan={2}>
                  <hr />
                </td>
              </tr>

              <tr>
                <td>
                  <b>💵 Menor costo</b>
                </td>
                <td>S/ {Number(resumen.costo_minimo).toLocaleString()}</td>
              </tr>

              <tr>
                <td>
                  <b>Código</b>
                </td>
                <td>{resumen.codigo_minimo}</td>
              </tr>

              <tr>
                <td>
                  <b>Descripción</b>
                </td>
                <td>{resumen.descripcion_minimo}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
