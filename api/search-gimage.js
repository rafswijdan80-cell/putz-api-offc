const fetch = require("node-fetch");

const googleSearchImage = async (query) => {
    if (!query) throw Error(`kata pencarian tidak boleh kosong`)
    const usp = {
        "as_st": "y",
        "as_q": query,
        "as_epq": "",
        "as_oq": "",
        "as_eq": "",
        "imgsz": "l",
        "imgar": "",
        "imgcolor": "",
        "imgtype": "jpg",
        "cr": "",
        "as_sitesearch": "",
        "as_filetype": "",
        "tbs": "",
        "udm": "2"
    }

    const headers = {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36"
    }

    const response = await fetch("https://www.google.com/search?" + new URLSearchParams(usp).toString(), {
        headers
    })

    if (!response.ok) throw Error(`gagal hit api ${response.status} ${response.statusText}\n${await response.text() || null}`)

    const html = await response.text()
    const match = html.match(/var m=(.*?);var a=m/)?.[1] || null
    if (!match) throw Error("no match found!")
    const json = JSON.parse(match)
    const images = Object.entries(json).filter(v => v[1]?.[1]?.[3]?.[0]).map(v =>
    ({
        title: v[1]?.[1]?.[25]?.[2003]?.[3] || null,
        imageUrl: v[1][1][3][0] || null,
        height: v[1][1][3][1] || null,
        width: v[1][1][3][2] || null,
        imageSize: v[1]?.[1]?.[25]?.[2000]?.[2] || null,
        referer: v[1]?.[1]?.[25]?.[2003]?.[2] || null,
        aboutUrl: v[1]?.[1]?.[25]?.[2003]?.[33] || null
    })
    )

    if (!images.length) throw Error(`hasil pencarian ${query} kosong.`)
    images.pop()
    return { total: images.length, images }
}

module.exports = {
  name: "Gimage",
  desc: "Search foto dari Google",
  category: "Search",
  parameters: {
    apikey: { type: "string", example: "skyy" },
    q: { type: "string", example: "kucing anggora" }
  },     
  path: "/search/gimage",
  async run(req, res) {
    const { apikey, q } = req.query;

    if (!global.apikey.includes(apikey)) {
      return res.json({ status: false, error: "Apikey invalid" });
    }

    if (!q) {
      return res.json({ status: false, error: "Query is required" });
    }

    try {
      const results = await googleSearchImage(q);
      res.status(200).json({
        status: true,
        result: results
      });
    } catch (error) {
      res.status(500).json({ status: false, error: error.message });
    }
  }
};
