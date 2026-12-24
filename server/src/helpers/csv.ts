import { HTTP_STATUS } from '@/constants/http-status';
import { AppError } from '@/helpers/errors';
import { messages } from '@/messages';

const BOM = '\ufeff'; // tells Excel that the file is UTF-8
const LINE_END = '\r\n';
const FORMULA_START = /^[=+\-@\t\r\n＝＋－＠]/;
const CELL = /(?:"([^"]*(?:""[^"]*)*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y;

/**
 * Writes rows as a CSV file that opens correctly in Excel. A text that starts like a formula gets ' in front,
 * so that Excel doesn't run it.
 * @words excel, export, table, download
 */
export function toCsv(rows: Record<string, unknown>[], columns: { key: string; title: string }[]): string {
  const lines = [columns.map(({ title }) => title), ...rows.map((row) => columns.map(({ key }) => row[key]))];
  return BOM + lines.map((cells) => cells.map(toCell).join(',') + LINE_END).join('');
}

/**
 * Reads a CSV file into one object for each row, with the titles of the first line as names.
 * @words excel, import, table, upload
 */
export function parseCsv(text: string): Record<string, string>[] {
  const [first, ...rows] = readRows(text.replace(BOM, ''));
  if (!first) return [];
  return rows.map(({ line, cells }) => {
    if (cells.length !== first.cells.length) throw refuse(messages.helpers.wrongRow(line));
    return Object.fromEntries(first.cells.map((title, index) => [title, cells[index] ?? '']));
  });
}

function toCell(value: unknown): string {
  const text = toText(value);
  const isFormula = typeof value === 'string' && FORMULA_START.test(text);
  const safe = isFormula ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  return typeof value === 'object' ? JSON.stringify(value) : (value as string | number | boolean).toString();
}

type Row = { line: number; cells: string[] };

function readRows(text: string): Row[] {
  const rows: Row[] = [];
  const cell = new RegExp(CELL);
  let row: Row = { line: 1, cells: [] };
  let line = 1;
  while (cell.lastIndex < text.length) {
    const match = cell.exec(text);
    if (!match) throw refuse(messages.helpers.wrongQuotes(line));
    const [all, quoted, plain, end] = match;
    row.cells.push(quoted?.replaceAll('""', '"') ?? plain ?? '');
    line += all.split(/\r\n|\n|\r/).length - 1;
    if (end !== ',') {
      rows.push(row);
      row = { line, cells: [] };
    }
  }
  if (row.cells.length > 0) rows.push({ ...row, cells: [...row.cells, ''] }); // the text ended with a comma
  const lastFull = rows.findLastIndex(({ cells }) => cells.join(',') !== '');
  return rows.slice(0, lastFull + 1); // empty lines at the end are no rows
}

function refuse(message: string): AppError {
  return new AppError(HTTP_STATUS.wrongInput, message);
}
