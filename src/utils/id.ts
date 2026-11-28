let counter = 0;

/** Generates a demo-only identifier. Not suitable for production use. */
export function generateId(prefix: string): string {
  counter += 1;
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${counter}-${random}`;
}

export function generateCaseId(sequence: number): string {
  const year = new Date().getFullYear();
  return `PRM-${year}-${String(sequence).padStart(6, '0')}`;
}
