(() => {
  "use strict";

  const consentKey = "rubensmatos_measurement_consent";
  const attributionKey = "rubensmatos_campaign_attribution";
  const knownGtmContainerId = "GTM-WBKXXHR9";
  const campaignKeys = [
    "gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign",
    "utm_term", "utm_content", "utm_id", "utm_adgroup", "utm_matchtype", "utm_device", "utm_loc"
  ];
  const trackedEvents = new Set();
  const body = document.body;
  const menuToggle = document.querySelector("[data-nav-toggle]");
  const menu = document.querySelector("[data-menu]");
  const consentBanner = document.querySelector("[data-consent-banner]");
  const year = document.querySelector("[data-year]");
  const hero = document.querySelector(".hero");
  const floatingWhatsapp = document.querySelector(".floating-whatsapp");
  let attribution = {};

  // GTM-WBKXXHR9 é conhecido, mas não é carregado aqui para não duplicar a tag Google Ads existente.
  void knownGtmContainerId;

  const getConsent = () => {
    try { return localStorage.getItem(consentKey); } catch { return null; }
  };

  const updateConsentMode = (granted) => {
    window.gtag?.("consent", "update", {
      ad_storage: granted ? "granted" : "denied",
      analytics_storage: granted ? "granted" : "denied",
      ad_user_data: granted ? "granted" : "denied",
      ad_personalization: granted ? "granted" : "denied"
    });
  };

  const readCampaignParameters = () => {
    const parameters = new URLSearchParams(window.location.search);
    const values = {};
    campaignKeys.forEach((key) => {
      const value = parameters.get(key);
      if (value) values[key] = value.slice(0, 150);
    });
    return values;
  };

  const refreshAttribution = () => {
    if (getConsent() !== "granted") return {};
    const fromUrl = readCampaignParameters();
    if (Object.keys(fromUrl).length) {
      try { sessionStorage.setItem(attributionKey, JSON.stringify(fromUrl)); } catch { /* storage unavailable */ }
      return fromUrl;
    }
    try { return JSON.parse(sessionStorage.getItem(attributionKey) || "{}"); } catch { return {}; }
  };

  const campaignSource = () => attribution.utm_source || (attribution.gclid || attribution.gbraid || attribution.wbraid ? "google_ads" : "direct");

  const setConsent = (choice) => {
    const granted = choice === "granted";
    try { localStorage.setItem(consentKey, choice); } catch { /* storage unavailable */ }
    updateConsentMode(granted);
    attribution = granted ? refreshAttribution() : {};
    if (consentBanner) consentBanner.hidden = true;
    body.classList.remove("has-consent-banner");
  };

  const openConsentPreferences = () => {
    if (!consentBanner) return;
    consentBanner.hidden = false;
    body.classList.add("has-consent-banner");
    consentBanner.querySelector("[data-consent-accept]")?.focus();
  };

  const sendEvent = (eventName, payload) => {
    if (getConsent() !== "granted" || trackedEvents.has(payload.event_id) || typeof window.gtag !== "function") return;
    trackedEvents.add(payload.event_id);
    window.gtag("event", eventName, payload);
  };

  const commercialMessage = body.dataset.whatsappMessage || "Olá, Rubens! Gostaria de conversar sobre um projeto para minha empresa.";
  const whatsappUrl = `https://wa.me/${body.dataset.whatsappNumber}?text=${encodeURIComponent(commercialMessage)}`;

  if (year) year.textContent = new Date().getFullYear();
  if (getConsent() === "granted") {
    updateConsentMode(true);
    attribution = refreshAttribution();
  } else if (!getConsent() && consentBanner) {
    consentBanner.hidden = false;
    body.classList.add("has-consent-banner");
  }

  document.querySelector("[data-consent-accept]")?.addEventListener("click", () => setConsent("granted"));
  document.querySelector("[data-consent-deny]")?.addEventListener("click", () => setConsent("denied"));
  document.querySelectorAll("[data-consent-open]").forEach((control) => control.addEventListener("click", openConsentPreferences));

  document.querySelectorAll("[data-whatsapp-cta]").forEach((link, index) => {
    link.href = whatsappUrl;
    link.addEventListener("click", () => {
      const eventId = `whatsapp-${index}-${Date.now()}`;
      const payload = {
        event_id: eventId,
        cta_location: link.dataset.ctaLocation || "unknown",
        page_path: window.location.pathname
      };
      sendEvent("whatsapp_click", payload);
      if (getConsent() === "granted") {
        window.gtag?.("event", "conversion", {
          send_to: "AW-18656893044/M1WYCJrb5tQdEPSwpsBF",
          event_id: eventId,
          transport_type: "beacon"
        });
      }
    });
  });

  const updateFloatingWhatsapp = () => {
    if (!hero || !floatingWhatsapp) return;
    floatingWhatsapp.classList.toggle("is-visible", hero.getBoundingClientRect().bottom < window.innerHeight * 0.35);
  };
  window.addEventListener("scroll", updateFloatingWhatsapp, { passive: true });
  window.addEventListener("resize", updateFloatingWhatsapp);
  updateFloatingWhatsapp();

  if (menuToggle && menu) {
    const closeMenu = () => {
      menu.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
    };
    menuToggle.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
    });
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });
    document.addEventListener("click", (event) => {
      if (menu.classList.contains("is-open") && !menu.contains(event.target) && event.target !== menuToggle) closeMenu();
    });
  }
})();
