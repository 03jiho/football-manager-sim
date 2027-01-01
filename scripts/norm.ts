export const norm = (s: string) => s.replace(/\(.*?\)/g, '').normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/ß/g, 'ss').replace(/æ/gi, 'ae').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z]/g, '');
