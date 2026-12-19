const COLUMNS = ['title', 'issn', 'eissn', 'publisher', 'quartile'];

// Quoted fields may hold the delimiter, quotes ("") and line breaks.
const splitCsv = (text: string, delimiter: string): string[][] => {
  const rows: string[][] = [[]];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) { rows[rows.length - 1].push(value); value = ''; }
    else if (char === '\n') { rows[rows.length - 1].push(value); value = ''; rows.push([]); }
    else if (char !== '\r') value += char;
  }
  rows[rows.length - 1].push(value);
  return rows;
};

// Reads the catalog columns by header name; other columns are ignored.
export const parseJournalCsv = (text: string): Array<Record<string, string>> => {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split('\n', 1)[0];
  const delimiter = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
  const [header, ...body] = splitCsv(clean, delimiter);
  const names = header.map(name => name.trim().toLowerCase());
  if (!names.includes('title')) return [];
  return body
    .map(cells => Object.fromEntries(COLUMNS.flatMap(column => {
      const cell = cells[names.indexOf(column)]?.trim();
      return cell ? [[column, column === 'quartile' ? cell.toUpperCase() : cell]] : [];
    })))
    .filter(row => row.title);
};
