import { useCallback, useEffect, useState } from "react";
import { registerSW } from "virtual:pwa-register";

const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PREVIEW_DOMAINS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PROJECT_DEV_HOST = "project--3611e229-271e-47ec-9c84-d27648251bea-dev";

function isRefusedContext() {
  const hostname = window.location.hostname.toLowerCase();
  const firstLabel = hostname.split(".")[0];
  const isPreview = PREVIEW_DOMAINS.some((domain) => hostname.endsWith(domain)) && PREVIEW_LABEL.test(firstLabel);
  const isProjectDev = PREVIEW_DOMAINS.some((domain) => hostname === `${PROJECT_DEV_HOST}${domain}`);

  return (
    !import.meta.env.PROD ||
    window.self !== window.top ||
    isPreview ||
    isProjectDev ||
    hostname === "lovableproject.com" ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "lovableproject-dev.com" ||
    hostname.endsWith(".lovableproject-dev.com") ||
    hostname === "beta.lovable.dev" ||
    hostname.endsWith(".beta.lovable.dev") ||
    new URLSearchParams(window.location.search).get("sw") === "off"
  );
}

async function unregisterAppWorker() {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((registration) => {
        const scriptUrl = registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL;
        return scriptUrl ? new URL(scriptUrl).pathname === "/sw.js" : registration.scope === `${window.location.origin}/`;
      })
      .map((registration) => registration.unregister()),
  );
}

export function useServiceWorkerUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateSW, setUpdateSW] = useState<((reload?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    let removeLoadListener: (() => void) | undefined;
    let removeControllerListener: (() => void) | undefined;

    const doRegister = () => {
      if (isRefusedContext()) {
        void unregisterAppWorker();
        return;
      }

      let hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;
      const onControllerChange = () => {
        if (!hadController) {
          hadController = true;
          return;
        }
        if (reloading) return;
        reloading = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      removeControllerListener = () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);

      const updateFunction = registerSW({
        immediate: false,
        onNeedRefresh() {
          setUpdateAvailable(true);
        },
        onRegisterError(error) {
          console.error("PWA registration failed", error);
        },
      });
      setUpdateSW(() => updateFunction);
    };

    if (document.readyState === "complete") {
      doRegister();
    } else {
      window.addEventListener("load", doRegister, { once: true });
      removeLoadListener = () => window.removeEventListener("load", doRegister);
    }

    return () => {
      removeLoadListener?.();
      removeControllerListener?.();
    };
  }, []);

  const applyUpdate = useCallback(async () => {
    if (updateSW) await updateSW(true);
    else window.location.reload();
  }, [updateSW]);

  const dismissUpdate = useCallback(() => setUpdateAvailable(false), []);

  return { updateAvailable, applyUpdate, dismissUpdate };
}
