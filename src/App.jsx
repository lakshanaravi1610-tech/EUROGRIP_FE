import { useCallback, useEffect, useRef, useState } from "react";
import { get, post, setUnauthorizedHandler } from "./api.js";
import Layout from "./components/Layout.jsx";
import { ErrorNote, Redirect } from "./components/ui.jsx";
import { useI18n } from "./i18n.jsx";
import { loadCatalogue } from "./offline/catalogue.js";
import { onSynced, requeue, syncNow } from "./offline/queue.js";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import { navigate, useLocation } from "./router.jsx";
import { findRoute } from "./routes.js";

const userKey = "eurogrip-user";

/* Who was signed in last, so the app can still open without a connection. */
function rememberedUser() {
  try { return JSON.parse(localStorage.getItem(userKey)); } catch { return null; }
}

export default function App() {
  const { t } = useI18n();
  const { pathname, query } = useLocation();
  const [user, setUser] = useState(undefined);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState(null);
  const [syncCount, setSyncCount] = useState(0);
  const signedIn = useRef(false);
  signedIn.current = Boolean(user);

  const remember = useCallback((next) => {
    if (next) localStorage.setItem(userKey, JSON.stringify({ id: next.id, phoneNumber: next.phoneNumber, role: next.role }));
    else localStorage.removeItem(userKey);
    setUser(next);
  }, []);

  const verify = useCallback(() => get("/auth/me")
    .then(remember)
    .catch((failure) => {
      if (failure.status !== 401) {
        setUser((current) => current ?? rememberedUser());
        return;
      }
      const hadSession = signedIn.current || rememberedUser();
      remember(null);
      if (hadSession) setExpired(true);
    }), [remember]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!signedIn.current) return;
      signedIn.current = false;
      remember(null);
      setExpired(true);
      navigate("/login");
    });
    verify();
    window.addEventListener("online", verify);
    return () => window.removeEventListener("online", verify);
  }, [remember, verify]);

  const shopId = user?.role === "MECHANIC" ? user.id : null;

  useEffect(() => {
    if (!shopId) return undefined;
    requeue(shopId).then(syncNow).catch(() => { /* offline storage is unavailable */ });
    loadCatalogue(shopId).catch(() => { /* pages report their own load errors */ });
    const send = () => syncNow().catch(() => {});
    const timer = setInterval(send, 30000);
    window.addEventListener("online", send);
    const unsubscribe = onSynced(() => setSyncCount((count) => count + 1));
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", send);
      unsubscribe();
    };
  }, [shopId]);

  async function signOut() {
    setError(null);
    try {
      await post("/auth/logout", undefined, { expireOn401: false });
    } catch (failure) {
      if (failure.status !== 401) return setError(failure);
    }
    remember(null);
    setExpired(false);
    navigate("/");
  }

  function signIn(next) {
    setExpired(false);
    remember(next);
    navigate("/", { replace: true });
  }

  if (user === undefined) return <main className="content-main page-shell"><p className="loading">{t("common.loading")}</p></main>;

  if (!user) {
    const home = pathname === "/";
    const signup = pathname === "/signup";
    const referral = query.get("ref");
    // Invitation links shared before sign-up had its own address point at /login.
    const elsewhere = pathname === "/login" && referral !== null ? `/signup?ref=${encodeURIComponent(referral)}`
      : home || signup || pathname === "/login" ? null : "/login";
    return (
      <Layout mainClass={home ? "home-main" : "auth-main"}>
        {elsewhere && <Redirect to={elsewhere} />}
        {home
          ? <Home />
          : <Login signup={signup} referral={referral} expired={expired} onSignIn={signIn} />}
      </Layout>
    );
  }

  const route = findRoute(pathname, user.role);
  const Page = route?.page;
  // Lists reload after queued entries reach the server; forms keep what is being typed.
  const key = `${pathname}:${["/", "/orders"].includes(pathname) ? syncCount : 0}`;
  return (
    <Layout user={user} onSignOut={signOut} mainClass={route?.mainClass}>
      <ErrorNote error={error} />
      {Page
        ? <Page key={key} user={user} params={route.params} query={query} syncCount={syncCount} />
        : <Redirect to="/" />}
    </Layout>
  );
}
