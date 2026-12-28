"""Run python guides/verify.py for static checks, or add --live to check deployed routes."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree
import json
import sys

ROOT = Path(__file__).resolve().parent.parent / "public"
HOST = "https://viterbi-ink.app"
AGENT = "OAI-SearchBot"
LIVE = "--live" in sys.argv


def load(route):
    if not LIVE:
        name = route[1:]
        if not name or name.endswith("/"):
            name += "index"
        return (ROOT / (name if "." in name else name + ".html")).read_text(encoding="utf-8")
    url = HOST + route
    # This simulates a user-agent string. Only provider logs can confirm a verified bot visit.
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot)"})
    with urlopen(req, timeout=15) as response:
        assert response.status == 200 and response.url == url, (url, response.url)
        assert "noindex" not in response.headers.get("X-Robots-Tag", "").lower(), url
        assert response.headers.get("cf-mitigated") != "challenge", url
        return response.read().decode("utf-8")


class Page(HTMLParser):
    def __init__(self, route):
        super().__init__()
        self.route = route
        self.tags = []
        self.metadata = []
        self.feed(load(route))

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def handle_data(self, data):
        if self.lasttag == 'script' and self.tags[-1][1].get("type") == "application/ld+json" and data.strip():
            self.metadata.append(json.loads(data))

    def values(self, kind, key, **filters):
        return [attrs.get(key) for tag, attrs in self.tags if tag == kind and filters.items() <= attrs.items()]


robots = RobotFileParser()
robots.parse(load("/robots.txt").splitlines())
assert HOST + "/sitemap.xml" in (robots.site_maps() or [])
sitemap = ElementTree.fromstring(load("/sitemap.xml"))
urls = [loc.text for loc in sitemap.findall("{*}url/{*}loc")]
expected = set()
for file in ROOT.rglob("*.html"):
    path = file.relative_to(ROOT).with_suffix("").as_posix()
    expected.add(HOST + "/" + (path[:-len("index")] if file.stem == "index" else path))
assert len(urls) == len(expected) and set(urls) == expected, set(urls) ^ expected
pages = {}
image_map = {
    item.findtext("{*}loc"): [loc.text for loc in item.findall("{*}image/{*}loc")]
    for item in sitemap.findall("{*}url")
}
assets = set()
for url in urls:
    assert robots.can_fetch(AGENT, url), url
    page = Page(urlsplit(url).path)
    assert page.values("link", "href", rel="canonical") == [url], url
    assert len(page.values("h1", "id")) == 1, url
    assert all("noindex" not in v.lower() for v in page.values("meta", "content", name="robots")), url
    assert any(page.values("meta", "content", name="description")), url
    if page.route not in ("/privacy", "/ink-lab"):
        assert page.values("a", "href").count("https://aeliasz.com/audens-labs/#support") == 1, url
        metadata, = page.metadata
        if page.route.startswith("/blog/"):
            nodes = {node["@type"]: node for node in metadata["@graph"]}
            article = nodes.get("Article")
            described = article["mainEntityOfPage"]["@id"] if article else nodes["Blog"]["url"]
            app = nodes["SoftwareApplication"]
            primary = article and article["image"]
        else:
            described = metadata["url"]
            app = metadata["mainEntity" if page.route == "/" else "about"]
            primary = metadata.get("primaryImageOfPage", {}).get("contentUrl")
        assert described == url, url
        assert app["installUrl"] == "https://play.google.com/store/apps/details?id=com.viterbi"
        preview, = page.values("meta", "content", property="og:image")
        assert page.values("meta", "content", name="twitter:image") == [preview], url
        assert any(page.values("meta", "content", property="og:image:alt")), url
        assets.add(preview)
        rendered = page.values("img", "src") + page.values("video", "poster")
        for srcset in page.values("img", "srcset"):
            if srcset:
                rendered.extend(part.split()[0] for part in srcset.split(","))
        assert set(image_map[url]) <= {urljoin(url, s) for s in rendered if s}, url
        assets.update(image_map[url])
        if image_map[url]:
            assert primary == preview == image_map[url][0], url
        else:
            assert not primary, url
        if page.route == "/":
            assert app["screenshot"] == image_map[url] and len(image_map[url]) > 1
    pages[url] = page

for asset in sorted(assets):
    assert asset.startswith(HOST + "/media/") and robots.can_fetch(AGENT, asset), asset
    source = ROOT / urlsplit(asset).path.lstrip("/")
    assert source.is_file(), asset
    if LIVE:
        with urlopen(Request(asset, headers={"User-Agent": AGENT}), timeout=15) as response:
            assert response.status == 200 and response.headers.get_content_type().startswith("image/"), asset
            assert response.read() == source.read_bytes(), asset
print(len(assets), "image files passed screenshot and preview checks.")

for url, page in pages.items():
    for href in page.values("a", "href"):
        target, _, fragment = urljoin(url, href).partition("#")
        if not target.startswith(HOST + "/"):
            continue
        assert target in pages, (url, href)
        if fragment:
            assert any(attrs.get("id") == fragment for _, attrs in pages[target].tags), (url, href)
    if page.route not in ("/", "/privacy", "/ink-lab"):
        parent, store = "/", "https://play.google.com/store/apps/details?id=com.viterbi"
        if page.route.startswith("/blog/"):
            slug = page.route[len("/blog/"):]
            parent = "/blog/" if slug else "/"
            store += "&referrer=utm_source%3Dblog%26utm_medium%3Dseo%26utm_campaign%3D" + (slug or "blog-index")
        assert page.route in pages[HOST + parent].values("a", "href"), url
        assert store in page.values("a", "href"), url
        assert page.values("meta", "content", property="og:url") == [url], url

print("Live" if LIVE else "Local", len(pages), "pages passed sitemap, robots, canonical and link checks.")
