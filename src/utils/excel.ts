import * as XLSX from "xlsx";

export const leerExcel = (archivo: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;

        const workbook = XLSX.read(data, {
          type: "binary",
        });

        const hoja = workbook.Sheets[workbook.SheetNames[0]];

        const json = XLSX.utils.sheet_to_json(hoja);
        const columnasObligatorias = [
          "itemnum",
          "description",
          "almacen",
          "binlocator",
          "cantidad",
          "unidad_medida",
        ];

        const columnasArchivo = Object.keys(json[0] || {});

        const faltantes = columnasObligatorias.filter(
          (c) => !columnasArchivo.includes(c)
        );

        if (faltantes.length > 0) {
          throw new Error(
            `El archivo no corresponde al formato DPWL.\n\nFaltan las columnas:\n${faltantes.join(
              ", "
            )}`
          );
        }
        resolve(json);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(reader.error);

    reader.readAsBinaryString(archivo);
  });
};
