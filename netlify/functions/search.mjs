
export default async (req) => {
  const q = new URL(req.url).searchParams.get("q")?.trim();

  if (!q || q.length > 120) {
    return new Response(JSON.stringify({error:"Consulta inválida"}), {
      status:400,
      headers:{"content-type":"application/json"}
    });
  }

  try {
    const url = new URL("https://archive.org/advancedsearch.php");
    url.searchParams.set("q", `(${q.replace(/[^\p{L}\p{N}\s_-]/gu," ").trim()}) AND mediatype:audio`);
    url.searchParams.set("fl[]","identifier");
    url.searchParams.append("fl[]","title");
    url.searchParams.append("fl[]","creator");
    url.searchParams.set("rows","18");
    url.searchParams.set("output","json");

    const response = await fetch(url);
    if (!response.ok) throw new Error("Search unavailable");

    const data = await response.json();
    const docs = data.response?.docs || [];

    const items = (await Promise.all(docs.slice(0,12).map(async d => {
      try {
        const m = await fetch(`https://archive.org/metadata/${encodeURIComponent(d.identifier)}`);
        if (!m.ok) return null;

        const meta = await m.json();
        const file = (meta.files || []).find(f =>
          /\.(mp3|ogg|m4a)$/i.test(f.name || "") && !f.name.includes("_")
        );

        if (!file) return null;

        return {
          title: d.title || d.identifier,
          creator: Array.isArray(d.creator) ? d.creator.join(", ") : (d.creator || ""),
          url: `https://archive.org/download/${encodeURIComponent(d.identifier)}/${file.name.split("/").map(encodeURIComponent).join("/")}`,
          identifier: d.identifier
        };
      } catch {
        return null;
      }
    }))).filter(Boolean);

    return new Response(JSON.stringify({items}), {
      headers:{
        "content-type":"application/json",
        "access-control-allow-origin":"*",
        "cache-control":"public, max-age=300"
      }
    });
  } catch {
    return new Response(JSON.stringify({error:"No se pudo consultar el catálogo"}), {
      status:502,
      headers:{"content-type":"application/json"}
    });
  }
};
