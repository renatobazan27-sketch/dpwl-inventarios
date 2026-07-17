import { supabase } from "./supabase";
import { leerExcel } from "./excel";

export async function importarPrecios(
  archivo: File,
  onProgress?: (actual: number, total: number) => void
) {
  const datos = await leerExcel(archivo);

  // Eliminar filas sin código
  const validos = datos.filter(
    (x: any) => x.itemnum && String(x.itemnum).trim() !== ""
  );

  // Eliminar duplicados por almacén + código
  const mapa = new Map<string, any>();

  validos.forEach((item: any) => {
    const llave = `${item.location}_${item.itemnum}`;

    if (!mapa.has(llave)) {
      mapa.set(llave, {
        codigo_material: item.itemnum,
        almacen: item.location,
        descripcion: item.description ?? "",
        unidad: item.issueunit ?? "",
        costo: Number(item.avgcost ?? 0),
        archivo_origen: archivo.name,
        ultima_carga: new Date(),
      });
    }
  });

  const registros = Array.from(mapa.values());

  // Borra los precios anteriores
  const { error: borrarError } = await supabase
    .from("precios_materiales")
    .delete()
    .neq("codigo_material", "");

  if (borrarError) throw borrarError;

  const BLOQUE = 1000;

  for (let i = 0; i < registros.length; i += BLOQUE) {
    const lote = registros.slice(i, i + BLOQUE);

    const { error } = await supabase.from("precios_materiales").insert(lote);

    if (error) throw error;

    if (onProgress) {
      onProgress(Math.min(i + BLOQUE, registros.length), registros.length);
    }
  }

  return registros.length;
}
