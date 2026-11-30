let catalog = { sections: [], whatsapp: "966551278921" };
let activeSectionId = null;

async function loadCatalog() {
  try {
    const [catRes, cfgRes] = await Promise.all([
      fetch("catalog.json", { cache: "no-store" }),
      fetch("site-config.json", { cache: "no-store" }).catch(() => null),
    ]);
    catalog = await catRes.json();
    if (cfgRes && cfgRes.ok) {
      const cfg = await cfgRes.json();
      if (cfg.store_title) {
        document.getElementById("store-title").textContent = cfg.store_title;
      }
      if (cfg.whatsapp) catalog.whatsapp = cfg.whatsapp;
    }
  } catch (e) {
    catalog = { sections: [], whatsapp: "966551278921", product_count: 0 };
  }
  render();
}

function formatPrice(p, currency) {
  const value = Number(p || 0).toFixed(2);
  if (currency === "SAR") return `${value} ر.س`;
  return `${value} ${currency || ""}`.trim();
}

function whatsappLink(product) {
  const phone = (catalog.whatsapp || "966551278921").replace(/\D/g, "");
  const lines = [
    "السلام عليكم، أرغب بطلب:",
    product.name,
    `السعر: ${formatPrice(product.price, product.currency)}`,
  ];
  if (product.color) lines.push(`اللون: ${product.color}`);
  if (product.sizes) lines.push(`المقاس: ${product.sizes}`);
  if (product.specs) lines.push(`المواصفات: ${product.specs}`);
  lines.push(`الرمز: ${product.sku}`);
  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${phone}?text=${text}`;
}

function metaLine(product) {
  const parts = [];
  if (product.color) parts.push(`اللون: ${product.color}`);
  if (product.sizes) parts.push(`المقاس: ${product.sizes}`);
  if (product.specs) parts.push(product.specs);
  return parts.join(" • ");
}

function resolveSectionFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const q = (params.get("section") || params.get("q") || "").trim();
  if (q) {
    const byTitle = catalog.sections.find(
      (s) => s.title === q || (s.slug && s.slug === q)
    );
    if (byTitle) return byTitle.id;
    const byId = catalog.sections.find((s) => s.id === q);
    if (byId) return byId.id;
  }
  const hash = (window.location.hash || "").replace(/^#/, "").trim();
  if (hash) {
    const hit = catalog.sections.find((s) => s.id === hash || s.slug === hash);
    if (hit) return hit.id;
  }
  return null;
}

function renderTabs() {
  const nav = document.getElementById("section-tabs");
  nav.innerHTML = "";
  if (!catalog.sections.length) return;
  const fromUrl = resolveSectionFromUrl();
  if (fromUrl) activeSectionId = fromUrl;
  if (!activeSectionId) activeSectionId = catalog.sections[0].id;

  catalog.sections.forEach((section) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab${section.id === activeSectionId ? " active" : ""}`;
    btn.textContent = `${section.title} (${section.products.length})`;
    btn.addEventListener("click", () => {
      activeSectionId = section.id;
      renderTabs();
      renderGrid();
    });
    nav.appendChild(btn);
  });
}

function renderGrid() {
  const grid = document.getElementById("catalog-grid");
  const empty = document.getElementById("empty-state");
  grid.innerHTML = "";

  const section = catalog.sections.find((s) => s.id === activeSectionId);
  const products = section ? section.products : [];

  if (!products.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "card";

    const media = document.createElement("div");
    media.className = "card-media";
    if (product.image) {
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = product.name;
      img.src = product.image;
      media.appendChild(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "placeholder";
      ph.textContent = "📦";
      media.appendChild(ph);
    }

    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h2");
    title.className = "card-title";
    title.textContent = product.name;

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = formatPrice(product.price, product.currency);

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = metaLine(product) || "—";

    const link = document.createElement("a");
    link.className = "btn-wa";
    link.href = whatsappLink(product);
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "اطلب الآن عبر واتساب";

    body.append(title, price, meta, link);
    card.append(media, body);
    grid.appendChild(card);
  });
}

function render() {
  const updated = document.getElementById("store-updated");
  if (catalog.updated_at) {
    updated.textContent = `آخر تحديث: ${new Date(catalog.updated_at).toLocaleString("ar-SA")} — ${catalog.product_count || 0} منتج`;
  } else {
    updated.textContent = "لم يُحدَّث الكتالوج بعد";
  }
  renderTabs();
  renderGrid();
}

loadCatalog();