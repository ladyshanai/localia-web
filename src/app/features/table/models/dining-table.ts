import { environment } from '../../../../environments/environment';

export interface DiningTable {
  id: number;
  name: string;
  /** Identifica a la mesa en su QR. */
  code: string;
}

/** No incluye el enlace del negocio: cambia con el nombre y dejaría inservibles los QR impresos. */
export function tableUrl(table: DiningTable): string {
  return `${environment.publicWebUrl.replace(/\/+$/, '')}/mesa/${table.code}`;
}

/** Orden natural: "Mesa 2" va antes que "Mesa 10". */
export function sortTables(tables: DiningTable[]): DiningTable[] {
  return [...tables].sort((a, b) =>
    a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' }),
  );
}

export function numberedNames(prefix: string, from: number, to: number): string[] {
  return Array.from({ length: to - from + 1 }, (_, index) => `${prefix.trim()} ${from + index}`);
}
