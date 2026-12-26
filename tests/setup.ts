import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { resetAdminBackend } from "./mocks/admin-backend";
import { resetCatalogBackend } from "./mocks/catalog-backend";
import { resetDevToolsBackend } from "./mocks/dev-tools-backend";
import { server } from "./mocks/node";
import { resetPersonaBackend } from "./mocks/persona-backend";
import { resetSettingsBackend } from "./mocks/settings-backend";
import { resetSupportBackend } from "./mocks/support-backend";

// Node >= 22 expõe um `localStorage` global nativo que, sem `--localstorage-file`,
// é `undefined` e sobrepõe-se ao do jsdom. Garantimos um Storage em memória.
class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.store.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, String(value));
  }
}

for (const name of ["localStorage", "sessionStorage"] as const) {
  Object.defineProperty(globalThis, name, {
    value: new MemoryStorage(),
    configurable: true,
    writable: true,
  });
}

// Backend fake (MSW): a call with no handler fails the test instead of going to the network
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

// Limpar DOM, storage e handlers de cada teste
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetAdminBackend();
  resetDevToolsBackend();
  // After the admin reset: it puts the personas back into the account search
  resetPersonaBackend();
  resetSettingsBackend();
  resetCatalogBackend();
  resetSupportBackend();
  localStorage.clear();
  sessionStorage.clear();
});

// Mock next/navigation globalmente
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

// Mock next/cache
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

// Somebody is logged in to the console: the backend clients check it before every call.
// lib/auth/__tests__/console-session.test.ts unmocks it to test the real thing.
vi.mock("@/lib/auth/console-session", () => {
  const user = { username: "backend", expiresAt: Date.now() + 12 * 60 * 60 * 1000 };
  return {
    SESSION_REQUIRED_MESSAGE: "A tua sessão na consola terminou. Entra de novo.",
    getConsoleUser: vi.fn(async () => user),
    authorizeConsoleCall: vi.fn(async () => user),
    startConsoleSession: vi.fn(async () => {}),
    endConsoleSession: vi.fn(async () => {}),
  };
});

// Mock next/headers
vi.mock("next/headers", () => ({
  headers: vi.fn(() => new Headers()),
  cookies: vi.fn(() => ({
    get: vi.fn(),
    getAll: vi.fn(() => []),
    set: vi.fn(),
    delete: vi.fn(),
    has: vi.fn(() => false),
  })),
}));
