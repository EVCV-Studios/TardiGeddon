// A deep copy of plain game data (objects, arrays, numbers, strings, typed
// arrays). Uses the browser's structuredClone; iOS 15.0 to 15.3 and older
// Android WebViews don't have it, and the CPU player and Rope Race copy the
// world every turn, so without this they threw on those phones.

export function deepClone<T>(v: T): T {
  if (typeof structuredClone === 'function') return structuredClone(v);
  return copy(v) as T;
}

function copy(v: unknown): unknown {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(copy);
  if (ArrayBuffer.isView(v)) return (v as unknown as Uint8Array).slice();
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) out[k] = copy((v as Record<string, unknown>)[k]);
  return out;
}
