/** Pages of the console. Each phase adds its routes here as they come to exist. */
export const ROUTES = {
  login: "/login",
  overview: "/",
  guides: "/guides",
  outbox: "/outbox",
  users: "/users",
  freights: "/freights",
  personas: "/personas",
  driverSimulator: "/simulators/driver",
  customerSimulator: "/simulators/customer",
  approvals: "/approvals",
  payments: "/payments",
  accountRecovery: "/account-recovery",
  settings: "/settings",
  support: "/support",
  disputes: "/disputes",
  incidents: "/incidents",
} as const;
