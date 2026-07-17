import { useState } from "react";
import { supabase } from "../utils/supabase";

type Props = {
  onLogin: (usuario: any) => void;
};

export default function Login({ onLogin }: Props) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [cargando, setCargando] = useState(false);

  const ingresar = async () => {
    if (!usuario || !clave) {
      alert("Ingrese usuario y contraseña");
      return;
    }

    setCargando(true);

    const { data, error } = await supabase
      .from("usuarios")
      .select("*")
      .eq("usuario", usuario.toLowerCase())
      .eq("password", clave)
      .eq("activo", true)
      .single();

    console.log("DATA:", data);
    console.log("ERROR:", error);

    setCargando(false);

    if (error || !data) {
      alert("Usuario o contraseña incorrecta");
      return;
    }

    // Actualiza la fecha del último ingreso
    await supabase
      .from("usuarios")
      .update({
        ultimo_login: new Date().toISOString(),
      })
      .eq("id", data.id);

    // ============================
    // Voz de bienvenida
    // ============================

    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();

      const hora = new Date().getHours();

      let saludo = "";

      if (hora < 12) {
        saludo = "Buenos días";
      } else if (hora < 19) {
        saludo = "Buenas tardes";
      } else {
        saludo = "Buenas noches";
      }

      const mensaje = new SpeechSynthesisUtterance(
        `${saludo} ${data.nombre}. Bienvenido.`
      );

      mensaje.lang = "es-PE";
      mensaje.rate = 0.82;
      mensaje.pitch = 1.08;
      mensaje.volume = 1;

      const voces = speechSynthesis.getVoices();

      const voz =
        voces.find((v) => v.name.includes("Helena")) ||
        voces.find((v) => v.name.includes("Sabina")) ||
        voces.find((v) => v.name.includes("Laura")) ||
        voces.find((v) => v.lang === "es-PE") ||
        voces.find((v) => v.lang === "es-ES") ||
        voces.find((v) => v.lang.startsWith("es"));

      if (voz) {
        mensaje.voice = voz;
      }

      setTimeout(() => {
        speechSynthesis.speak(mensaje);
      }, 500);
    }

    onLogin(data);
  };

  return (
    <div
      style={{
        margin: "220px auto",
        padding: 20,
        width: 360,
        background: "rgba(255,255,255,0.90)",
        backdropFilter: "blur(6px)",
        borderRadius: 10,
        boxShadow: "0 5px 20px rgba(0,0,0,0.25)",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <h2
        style={{
          textAlign: "center",
          marginBottom: 10,
          color: "#006400",
        }}
      >
        📦 Inventarios DPWL
      </h2>

      <input
        type="text"
        placeholder="Usuario"
        value={usuario}
        onChange={(e) => setUsuario(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && ingresar()}
        style={{
          padding: 10,
          fontSize: 15,
        }}
      />

      <input
        type="password"
        placeholder="Contraseña"
        value={clave}
        onChange={(e) => setClave(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && ingresar()}
        style={{
          padding: 10,
          fontSize: 15,
        }}
      />

      <button
        onClick={ingresar}
        disabled={cargando}
        style={{
          background: "#008000",
          color: "white",
          padding: 12,
          border: "none",
          borderRadius: 5,
          cursor: "pointer",
          fontWeight: "bold",
          fontSize: 15,
        }}
      >
        {cargando ? "Ingresando..." : "Ingresar"}
      </button>
    </div>
  );
}
