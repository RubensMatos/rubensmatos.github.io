(() => {
  "use strict";

  const consentKey = "rubensmatos_measurement_consent";
  const attributionKey = "rubensmatos_campaign_attribution";
  const tracked = new Set();
  const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid"];
  const menuToggle = document.querySelector("[data-nav-toggle]");
  const menu = document.querySelector("[data-menu]");
  const year = document.querySelector("[data-year]");
  const consentBanner = document.querySelector("[data-consent-banner]");
  let viewTrackingStarted = false;

  const getConsent = () => {
    try { return localStorage.getItem(consentKey); } catch { return null; }
  };

  const setConsent = (choice) => {
    try { localStorage.setItem(consentKey, choice); } catch { /* storage can be unavailable */ }
    const granted = choice === "granted";
    window.gtag?.("consent", "update", {
      ad_storage: granted ? "granted" : "denied",
      analytics_storage: granted ? "granted" : "denied",
      ad_user_data: granted ? "granted" : "denied",
      ad_personalization: granted ? "granted" : "denied"
    });
    if (consentBanner) consentBanner.hidden = true;
    if (granted) startViewTracking();
  };

  const getAttribution = () => {
    const params = new URLSearchParams(window.location.search);
    const current = {};
    campaignKeys.forEach((key) => {
      const value = params.get(key);
      if (value) current[key] = value.slice(0, 150);
    });
    if (Object.keys(current).length) {
      try { sessionStorage.setItem(attributionKey, JSON.stringify(current)); } catch { /* unavailable */ }
      return current;
    }
    try { return JSON.parse(sessionStorage.getItem(attributionKey) || "{}"); } catch { return {}; }
  };

  const attribution = getAttribution();
  const campaignSource = attribution.utm_source || (attribution.gclid || attribution.gbraid || attribution.wbraid ? "google_ads" : "direct");

  const sendEvent = (eventName, payload = {}) => {
    const key = `${eventName}:${payload.event_id || ""}`;
    if (!eventName || getConsent() !== "granted" || tracked.has(key)) return;
    if (payload.event_id) tracked.add(key);
    const eventPayload = { page_path: window.location.pathname, campaign_source: campaignSource, ...payload };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, ...eventPayload });
    if (typeof window.gtag === "function") window.gtag("event", eventName, eventPayload);
  };

  const sendAdsWhatsappConversion = (eventId) => {
    if (getConsent() !== "granted" || typeof window.gtag !== "function") return;
    window.gtag("event", "conversion", { send_to: "AW-17081111894/5S1mCMff1tIaENaq9NA_", event_id: eventId });
  };

  if (year) year.textContent = new Date().getFullYear();
  if (!getConsent() && consentBanner) consentBanner.hidden = false;
  document.querySelector("[data-consent-accept]")?.addEventListener("click", () => setConsent("granted"));
  document.querySelector("[data-consent-deny]")?.addEventListener("click", () => setConsent("denied"));

  document.querySelectorAll("[data-whatsapp-cta]").forEach((link, index) => {
    link.addEventListener("click", () => {
      const eventId = `whatsapp-${index}-${Date.now()}`;
      sendEvent("whatsapp_click", {
        event_id: eventId,
        cta_location: link.dataset.ctaLocation || "unknown",
        service_interest: link.dataset.serviceInterest || "",
        cta_text: (link.textContent || "WhatsApp").trim().slice(0, 80)
      });
      sendAdsWhatsappConversion(eventId);
    });
  });

  document.querySelectorAll("[data-track-project-link]").forEach((link) => {
    link.addEventListener("click", () => sendEvent("view_project", {
      event_id: `project-${link.dataset.projectName || ""}`,
      project_name: link.dataset.projectName || ""
    }));
  });

  const startViewTracking = () => {
    if (viewTrackingStarted || !("IntersectionObserver" in window)) return;
    viewTrackingStarted = true;
    const observers = { service: "view_service", project: "view_project", faq: "view_faq" };
    Object.entries(observers).forEach(([type, eventName]) => {
      const elements = document.querySelectorAll(`[data-track-view="${type}"]`);
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const node = entry.target;
          const key = `${type}-${node.id || node.dataset.projectName || Array.from(elements).indexOf(node)}`;
          sendEvent(eventName, {
            event_id: key,
            service_interest: node.dataset.serviceInterest || "",
            project_name: node.dataset.projectName || ""
          });
          observer.unobserve(node);
        });
      }, { threshold: 0.45 });
      elements.forEach((element) => observer.observe(element));
    });
  };

  if (getConsent() === "granted") startViewTracking();

  if (menuToggle && menu) {
    menuToggle.addEventListener("click", () => {
      const opened = menu.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(opened));
      menuToggle.setAttribute("aria-label", opened ? "Fechar menu" : "Abrir menu");
    });
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      menu.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
    }));
  }
})();
