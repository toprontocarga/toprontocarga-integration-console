import { describe, expect, it } from "vitest";
import {
  accountActions,
  accountFreightsHref,
  accountOutboxHref,
  approvalsHref,
  userHref,
} from "@/features/users/links";
import { buildDevUser, buildDriver, buildWallet } from "@/tests/fixtures/dev-user";

describe("account links", () => {
  it("builds the pages that act on one account", () => {
    expect(userHref("user 1")).toBe("/users/user%201");
    expect(approvalsHref("driver-kyc", "drv-1")).toBe("/approvals?queue=driver-kyc&q=drv-1");
    expect(approvalsHref("vehicles", "drv-1")).toBe("/approvals?queue=vehicles");
    expect(accountFreightsHref("user-1")).toBe("/freights?userId=user-1");
  });

  it("filters the outbox by phone, else by email, else not at all", () => {
    expect(accountOutboxHref({ phone: "+244923000111", email: "a@b.ao" })).toBe(
      "/outbox?to=%2B244923000111",
    );
    expect(accountOutboxHref({ phone: null, email: "a@b.ao" })).toBe("/outbox?to=a%40b.ao");
    expect(accountOutboxHref({ phone: null, email: null })).toBe("/outbox");
  });
});

describe("accountActions", () => {
  it("offers KYC, payments and recovery to a customer", () => {
    const actions = accountActions(buildDevUser({ id: "user-ana", wallet: buildWallet() }));

    expect(actions.map((action) => action.label)).toEqual([
      "Mensagens enviadas",
      "KYC de clientes",
      "Pagamentos",
      "Recuperação de conta",
      "Fretes",
    ]);
  });

  it("offers driver KYC and vehicles to a driver, without payments before the wallet", () => {
    const actions = accountActions(
      buildDevUser({
        id: "drv-1",
        role: "DRIVER",
        driver: buildDriver(),
        phone: null,
        email: null,
      }),
    );

    expect(actions).toEqual([
      { label: "KYC do motorista", href: "/approvals?queue=driver-kyc&q=drv-1" },
      { label: "Veículos por verificar", href: "/approvals?queue=vehicles" },
      { label: "Fretes", href: "/freights?userId=drv-1" },
    ]);
  });
});
