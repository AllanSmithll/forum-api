export function createSqlMock() {
  const calls: { method: string; args: unknown[] }[] = [];
  const plan = { kind: 'plan' };

  const chain: object = new Proxy(
    {},
    {
      get: (_, method: string) => (...args: unknown[]) => {
        calls.push({ method, args });
        return method === 'build' ? plan : chain;
      },
    },
  );

  const sql = new Proxy({}, { get: () => chain });
  const rows = vi.fn<() => unknown[]>(() => []);
  const query = vi.fn(() => ({ toArray: async () => rows() }));

  return { sql, query, rows, calls, plan };
}
