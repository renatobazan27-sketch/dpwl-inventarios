import { useState, useEffect } from "react";

export default function Barrido() {
  const [materiales, setMateriales] = useState<any[]>([]);

  useEffect(() => {
    const datos = localStorage.getItem("proyectos");

    if (!datos) return;

    const proyectos = JSON.parse(datos);

    const proyecto = proyectos[proyectos.length - 1];

    if (proyecto?.materiales) {
      const materialesConConteo = proyecto.materiales.map((m: any) => ({
        ...m,
        conteo: "",
        observacion: "",
      }));

      setMateriales(materialesConConteo);
    }
  }, []);

  const actualizarConteo = (index: number, campo: string, valor: string) => {
    const copia = [...materiales];

    copia[index][campo] = valor;

    setMateriales(copia);
  };

  const totalItems = materiales.length;

  const contados = materiales.filter(
    (m) => m.conteo !== "" && m.conteo !== null
  ).length;

  const pendientes = totalItems - contados;

  const avance =
    totalItems > 0 ? ((contados / totalItems) * 100).toFixed(1) : 0;

  return (
    <div style={{ padding: 20 }}>
      <h1>📦 Inventario Barrido</h1>

      <div
        style={{
          marginBottom: 20,
          padding: 10,
          background: "#f2f2f2",
          border: "1px solid #ccc",
        }}
      >
        <b>Total Items:</b> {totalItems}
        <br />
        <b>Contados:</b> {contados}
        <br />
        <b>Pendientes:</b> {pendientes}
        <br />
        <b>Avance:</b> {avance}%
      </div>

      <table
        border={1}
        cellPadding={10}
        style={{
          borderCollapse: "collapse",
          width: "100%",
        }}
      >
        <thead>
          <tr>
            <th>Ubicación</th>
            <th>Código</th>
            <th>Descripción</th>
            <th>Conteo</th>
            <th>Observación</th>
          </tr>
        </thead>

        <tbody>
          {materiales.map((m, index) => (
            <tr key={index}>
              <td>{m.location}</td>
              <td>{m.itemnum}</td>
              <td>{m.description}</td>

              <td>
                <input
                  type="number"
                  value={m.conteo}
                  onChange={(e) =>
                    actualizarConteo(index, "conteo", e.target.value)
                  }
                />
              </td>

              <td>
                <input
                  type="text"
                  value={m.observacion}
                  onChange={(e) =>
                    actualizarConteo(index, "observacion", e.target.value)
                  }
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
