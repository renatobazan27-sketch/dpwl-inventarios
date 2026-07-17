import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

type Props = {
  usuario: string;
  abrirInventario: (proyecto: any) => void;
};

export default function MisInventarios({ usuario, abrirInventario }: Props) {
  const [proyectos, setProyectos] = useState<any[]>([]);

  useEffect(() => {
    cargarProyectos();
  }, []);

  const cargarProyectos = async () => {
    const { data, error } = await supabase
      .from("proyectos")
      .select("*")
      .order("fecha", { ascending: false });

    if (error) {
      console.log(error);
      return;
    }

    setProyectos(data || []);
  };

  return (
    <div
      style={{
        padding: 15,
        maxWidth: 500,
        margin: "0 auto",
      }}
    >
      <h2
        style={{
          textAlign: "center",
          marginBottom: 5,
        }}
      >
        📦 Mis Inventarios
      </h2>

      <p
        style={{
          textAlign: "center",
          marginBottom: 20,
        }}
      >
        Usuario: <b>{usuario}</b>
      </p>

      {proyectos.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: 30,
          }}
        >
          No hay inventarios cargados
        </div>
      ) : (
        proyectos.map((p) => (
          <div
            key={p.id}
            style={{
              background: "#fff",
              borderRadius: 12,
              padding: 15,
              marginBottom: 15,
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: 17,
                color: "#006400",
                marginBottom: 10,
              }}
            >
              📦 {p.codigo}
            </div>

            <div>
              <b>Almacén:</b> {p.almacen}
            </div>

            <div>
              <b>Tipo:</b> {p.tipo}
            </div>

            <div>
              <b>Responsable:</b> {p.responsable}
            </div>

            <div style={{ marginTop: 8 }}>
              <span
                style={{
                  padding: "6px 12px",
                  borderRadius: 20,
                  fontWeight: "bold",
                  background:
                    p.estado === "EN PROCESO"
                      ? "#d4edda"
                      : p.estado === "PENDIENTE APROBACION"
                      ? "#fff3cd"
                      : "#f8d7da",
                }}
              >
                {p.estado}
              </span>
            </div>

            <div
              style={{
                marginTop: 10,
              }}
            >
              <b>Fecha:</b> {p.fecha}
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                marginTop: 15,
              }}
            >
              <button
                style={{
                  flex: 1,
                  background: "#1976d2",
                  color: "white",
                  border: "none",
                  padding: 10,
                  borderRadius: 8,
                  cursor: "pointer",
                }}
                onClick={() => {
                  abrirInventario(p);
                }}
              >
                👁 Ver
              </button>

              {p.estado === "EN PROCESO" && (
                <button
                  style={{
                    flex: 2,
                    background: "#28a745",
                    color: "white",
                    border: "none",
                    padding: 10,
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                  onClick={() => abrirInventario(p)}
                >
                  📝 Conteo Inicial
                </button>
              )}

              {p.estado === "RECONTEO" && (
                <button
                  style={{
                    flex: 2,
                    background: "#ff9800",
                    color: "white",
                    border: "none",
                    padding: 10,
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                  onClick={() => abrirInventario(p)}
                >
                  🔄 Reconteo
                </button>
              )}

              {p.estado === "CERRADO" && (
                <button
                  disabled
                  style={{
                    flex: 2,
                    background: "#6c757d",
                    color: "white",
                    border: "none",
                    padding: 10,
                    borderRadius: 8,
                    fontWeight: "bold",
                    opacity: 0.8,
                  }}
                >
                  🔒 Inventario Cerrado
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
