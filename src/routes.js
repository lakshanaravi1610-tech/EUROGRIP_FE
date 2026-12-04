import Dashboard from "./pages/Dashboard.jsx";
import Catalogue from "./pages/Catalogue.jsx";
import Customers from "./pages/Customers.jsx";
import Sales from "./pages/Sales.jsx";
import Orders from "./pages/Orders.jsx";
import OrderForm from "./pages/OrderForm.jsx";
import Rewards from "./pages/Rewards.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import Referrals from "./pages/Referrals.jsx";
import ShopProfile from "./pages/ShopProfile.jsx";
import Subscription from "./pages/Subscription.jsx";
import Vault from "./pages/Vault.jsx";
import OfflineQueue from "./pages/OfflineQueue.jsx";
import Analytics from "./pages/admin/Analytics.jsx";
import Inventory from "./pages/admin/Inventory.jsx";
import TyreForm from "./pages/admin/TyreForm.jsx";
import AdminOrders from "./pages/admin/AdminOrders.jsx";
import AdminRewards from "./pages/admin/AdminRewards.jsx";
import RewardForm from "./pages/admin/RewardForm.jsx";
import Redemptions from "./pages/admin/Redemptions.jsx";
import Subscriptions from "./pages/admin/Subscriptions.jsx";
import Economics from "./pages/admin/Economics.jsx";

const mechanic = ["MECHANIC"];
const admin = ["ADMIN"];
const anyRole = ["MECHANIC", "ADMIN"];

/* A role only reaches the pages listed for it; the services enforce the same rules on the server. */
const routes = [
  { path: "/", roles: anyRole, page: Dashboard, mainClass: "dashboard-main" },
  { path: "/catalogue", roles: mechanic, page: Catalogue, nav: "nav.catalogue" },
  { path: "/sales", roles: mechanic, page: Sales, nav: "vault.sales" },
  { path: "/customers", roles: mechanic, page: Customers, nav: "customers.title" },
  { path: "/orders", roles: mechanic, page: Orders, nav: "order.history" },
  { path: "/orders/new", roles: mechanic, page: OrderForm },
  { path: "/rewards", roles: mechanic, page: Rewards, nav: "rewards.title" },
  { path: "/leaderboard", roles: anyRole, page: Leaderboard, nav: "leaderboard.title" },
  { path: "/referrals", roles: mechanic, page: Referrals, nav: "referral.title" },
  { path: "/shop", roles: mechanic, page: ShopProfile, nav: "shopProfile.title" },
  { path: "/subscription", roles: mechanic, page: Subscription, nav: "subscription.title" },
  { path: "/vault", roles: mechanic, page: Vault, nav: "vault.title" },
  { path: "/offline", roles: mechanic, page: OfflineQueue },
  { path: "/admin/analytics", roles: admin, page: Analytics, nav: "analytics.title" },
  { path: "/admin/inventory", roles: admin, page: Inventory, nav: "admin.inventory" },
  { path: "/admin/inventory/new", roles: admin, page: TyreForm },
  { path: "/admin/inventory/:id", roles: admin, page: TyreForm },
  { path: "/admin/orders", roles: admin, page: AdminOrders, nav: "admin.orders" },
  { path: "/admin/rewards", roles: admin, page: AdminRewards, nav: "admin.rewards" },
  { path: "/admin/rewards/new", roles: admin, page: RewardForm },
  { path: "/admin/rewards/:id", roles: admin, page: RewardForm },
  { path: "/admin/redemptions", roles: admin, page: Redemptions, nav: "admin.rewardRequests" },
  { path: "/admin/subscriptions", roles: admin, page: Subscriptions, nav: "admin.subscriptions" },
  { path: "/admin/economics", roles: admin, page: Economics, nav: "admin.economics" },
];

function match(pattern, pathname) {
  const expected = pattern.split("/");
  const actual = pathname.split("/");
  if (expected.length !== actual.length) return null;
  const params = {};
  for (let index = 0; index < expected.length; index += 1) {
    if (expected[index].startsWith(":") && actual[index]) params[expected[index].slice(1)] = actual[index];
    else if (expected[index] !== actual[index]) return null;
  }
  return params;
}

export function findRoute(pathname, role) {
  for (const route of routes) {
    const params = route.roles.includes(role) && match(route.path, pathname);
    if (params) return { ...route, params };
  }
  return null;
}

export function navFor(role) {
  const items = routes.filter((route) => route.roles.includes(role) && (route.nav || route.path === "/"));
  return items.map((route) => ({
    path: route.path,
    label: route.nav ?? "nav.home",
    isCurrent: (pathname) => pathname === route.path || (route.path !== "/" && pathname.startsWith(`${route.path}/`)),
  }));
}
