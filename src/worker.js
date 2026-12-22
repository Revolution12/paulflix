
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/.netlify/functions/archive") {
      const params = url.searchParams;
      const action = params.get("action");

      try {
        if (action === "search") {
          const page = Math.max(1, Number(params.get("page")) || 1);
          const sort = params.get("sort") === "date"
            ? "date desc"
            : "downloads desc";

          const mode = params.get("mode") || "all";
          const search = (params.get("q") || "").trim();

          let query =
            "mediatype:movies AND (rights:publicdomain OR licenseurl:*publicdomain*)";

          const categories = {
            silent: "silent",
            horror: "horror",
            comedy: "comedy",
            animation: "animation"
          };

          if (categories[mode]) {
            query += ` AND (${categories[mode]})`;
          }

          if (search) {
            const safe = search.replace(
              /[+\-&|!(){}[\]^"~*?:\\/]/g,
              " "
            );
            query += ` AND (title:(${safe}) OR description:(${safe}) OR creator:(${safe}))`;
          }

          const api = new URL(
            "https://archive.org/advancedsearch.php"
          );

          api.searchParams.set("q", query);
          api.searchParams.set(
            "fl[]",
            "identifier,title,creator,date,description,rights,licenseurl,downloads"
          );
          api.searchParams.set("rows", "24");
          api.searchParams.set("page", String(page));
          api.searchParams.set("sort[]", sort);
          api.searchParams.set("output", "json");

          const response = await fetch(api);

          if (!response.ok) {
            throw new Error("Internet Archive search failed.");
          }

          const data = await response.json();

          const results = (data.response?.docs || []).map(item => ({
            identifier: item.identifier,
            title: item.title,
            creator: item.creator,
            year: String(item.date || "").slice(0, 4),
            description: item.description,
            rights: item.rights,
            licenseurl: item.licenseurl
          }));

          return json({
            results,
            totalPages: Math.ceil(
              (data.response?.numFound || 0) / 24
            )
          });
        }

        if (action === "item") {
          const id = params.get("id");

          if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
            return json({ error: "Invalid movie ID." }, 400);
          }

          const response = await fetch(
            `https://archive.org/metadata/${encodeURIComponent(id)}`
          );

          if (!response.ok) {
            throw new Error("Could not retrieve movie information.");
          }

          const data = await response.json();

          const videoFiles = (data.files || []).filter(file => {
            const name = (file.name || "").toLowerCase();

            return (
              /\.(mp4|webm|ogv|ogg)$/.test(name) &&
              !name.includes("__ia_thumb")
            );
          });

          videoFiles.sort(
            (a, b) => Number(b.size || 0) - Number(a.size || 0)
          );

          if (!videoFiles.length) {
            return json({ video: null });
          }

          const file = videoFiles[0];

          const downloadUrl =
            `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(file.name)}`;

          return json({
            video: {
              name: file.name,
              url: downloadUrl,
              downloadUrl,
              sizeLabel: file.size
                ? `${(Number(file.size) / 1024 / 1024).toFixed(1)} MB`
                : "Size unknown"
            }
          });
        }

        return json({ error: "Unknown action." }, 400);

      } catch (error) {
        return json({
          error: error.message || "Something went wrong."
        }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
