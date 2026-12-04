import { useSyncExternalStore } from "react";

const changed = "eurogrip:navigate";

export function navigate(to, { replace = false } = {}) {
  window.history[replace ? "replaceState" : "pushState"](null, "", to);
  window.dispatchEvent(new Event(changed));
  window.scrollTo(0, 0);
}

function subscribe(listener) {
  window.addEventListener("popstate", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(changed, listener);
  };
}

export function useLocation() {
  const url = useSyncExternalStore(subscribe, () => window.location.pathname + window.location.search);
  const [pathname, search = ""] = url.split("?");
  return { pathname, query: new URLSearchParams(search) };
}

export function Link({ to, children, onClick, ...rest }) {
  function follow(event) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate(to);
  }
  return <a href={to} onClick={follow} {...rest}>{children}</a>;
}
