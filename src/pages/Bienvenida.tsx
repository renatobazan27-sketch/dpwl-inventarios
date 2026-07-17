import { useEffect } from "react";

type Props = {
  usuario: any;
  onFinalizar: () => void;
};

export default function Bienvenida({ usuario, onFinalizar }: Props) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinalizar();
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const hora = new Date().getHours();

  let saludo = "Bienvenido";

  if (hora < 12) saludo = "Buenos días";
  else if (hora < 19) saludo = "Buenas tardes";
  else saludo = "Buenas noches";

  const icono =
    usuario?.rol === "ADMIN"
      ? "👨‍💼"
      : usuario?.rol === "SUPERVISOR"
      ? "🛡️"
      : "📋";

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg,#006400,#0b8f3d)",
        color: "white",
        flexDirection: "column",
        fontFamily: "Segoe UI",
      }}
    >
      <div
        style={{
          background: "rgba(255,255,255,0.10)",
          padding: 40,
          borderRadius: 20,
          backdropFilter: "blur(8px)",
          textAlign: "center",
          width: 420,
          boxShadow: "0 10px 40px rgba(0,0,0,.35)",
        }}
      >
        <h1 style={{ margin: 0 }}>📦 DPWL LOGISTICS</h1>

        <h2 style={{ marginTop: 35 }}>{saludo}</h2>

        <h1 style={{ marginTop: 5 }}>{usuario?.nombre}</h1>

        <h3>
          {icono} {usuario?.rol}
        </h3>

        <div
          style={{
            marginTop: 35,
            fontSize: 18,
          }}
        >
          Cargando sistema...
        </div>

        <div
          style={{
            marginTop: 20,
            fontSize: 35,
          }}
        >
          ⏳
        </div>
      </div>
    </div>
  );
}
