const json = (data, statusCode = 200) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*"
  },
  body: JSON.stringify(data)
});

export const handler = async (event) => {
  const params = event.queryStringParameters || {};
  const action = params.action;

  try {
    if (action === "search") {
      const page = Math.max(1, Number(params.page) || 1);
      const sort = params.sort === "date" ? "date desc" : "downloads desc";
      const mode = params.mode || "all";
      const search = (params.q || "").trim();

      let query =
        'mediatype:movies AND (rights:publicdomain OR licenseurl:*publicdomain*)';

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
        const safe = search.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ");
        query += ` AND (title:(${safe}) OR description:(${safe}) OR creator:(${safe}))`;
      }

      const url = new URL("https://archive.org/advancedsearch.php");
      url.searchParams.set("q", query);
      url.searchParams.set(
        "fl[]",
        "identifier,title,creator,date,description,rights,licenseurl,downloads"
      );
      url.searchParams.set("rows", "24");
      url.searchParams.set("page", String(page));
      url.searchParams.set("sort[]", sort);
      url.searchParams.set("output", "json");

      const response = await fetch(url);
      if (!response.ok) throw new Error("Internet Archive search failed.");

      const data = await response.json();
      const docs = data.response?.docs || [];

      const results = docs.map(item => ({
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
        totalPages: Math.ceil((data.response?.numFound || 0) / 24)
      });
    }

    if (action === "item") {
      const id = params.id;
      if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
        return json({ error: "Invalid movie ID." }, 400);
      }

      const response = await fetch(
        `https://archive.org/metadata/${encodeURIComponent(id)}`
      );

      if (!response.ok) throw new Error("Could not retrieve movie information.");

      const data = await response.json();
      const files = data.files || [];

      const videoFiles = files.filter(file => {
        const name = (file.name || "").toLowerCase();
        return (
          /\.(mp4|webm|ogv|ogg)$/.test(name) &&
          !file.name.includes("__ia_thumb")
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
    return json({ error: error.message || "Something went wrong." }, 500);
  }
};
