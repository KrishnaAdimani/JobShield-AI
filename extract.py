import sys
import io
import zipfile
import socket
import ipaddress
from urllib.parse import urlsplit, urljoin
from urllib.robotparser import RobotFileParser
import urllib3
import ssl
import certifi
from bs4 import BeautifulSoup
from defusedxml import ElementTree
from pypdf import PdfReader


def document(kind, data):
    if kind == "txt":
        return data.decode("utf-8-sig")
    if kind == "pdf" and data.startswith(b"%PDF-"):
        doc = PdfReader(io.BytesIO(data), strict=True)
        if doc.is_encrypted or len(doc.pages) > 100:
            raise ValueError()
        return "\n".join(p.extract_text() for p in doc.pages)
    if kind == "docx":
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if sum(t.file_size for t in z.infolist()) > 30000000:
                raise ValueError()
            root = ElementTree.fromstring(z.read("word/document.xml"))
            return " ".join(n.text or "" for n in root.iter() if n.tag.endswith("}t"))
    raise ValueError()


def fetch(url, robot=False):
    u = urlsplit(url)
    if (
        u.scheme != "https"
        or u.port not in (443, None)
        or u.username is not None
        or not u.hostname
        or "\\" in url
        or "%" in u.netloc
    ):
        raise ValueError()
    host = u.hostname.encode("idna").decode()
    ips = [
        ipaddress.ip_address(r[4][0])
        for r in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    ]
    if (
        not ips
        or not any(i.version == 4 for i in ips)
        or any(not i.is_global or i.is_multicast for i in ips)
    ):
        raise ValueError()
    ip = next(i for i in ips if i.version == 4)
    if not robot:
        rules = RobotFileParser()
        rules.parse(fetch("https://" + host + "/robots.txt", True).splitlines())
        if (
            not rules.can_fetch("JobShield", url)
            or rules.crawl_delay("JobShield")
            or rules.request_rate("JobShield")
        ):
            raise ValueError()
    context = ssl.create_default_context()
    context.load_verify_locations(certifi.where())
    with urllib3.HTTPSConnectionPool(
        str(ip), server_hostname=host, assert_hostname=host, ssl_context=context
    ) as pool:
        res = pool.urlopen(
            "GET",
            (u.path or "/") + ("?" + u.query if u.query else ""),
            headers={
                "Host": host,
                "User-Agent": "JobShield/1.0",
                "Accept-Encoding": "identity",
            },
            redirect=False,
            retries=False,
            timeout=4,
            preload_content=False,
        )
        if robot and res.status == 404:
            return ""
        if not robot and res.status in (301, 302, 303, 307, 308):
            return (urljoin(url, res.headers["Location"]),)
        if (
            res.status != 200
            or res.headers.get("Content-Encoding", "identity") != "identity"
            or ("text/plain" if robot else "text/html")
            not in res.headers.get("Content-Type", "")
        ):
            raise ValueError()
        data = res.read(1500001)
        if len(data) > 1500000:
            raise ValueError()
        return data.decode("utf8", "replace")


def page(url):
    for _ in range(4):
        body = fetch(url)
        if isinstance(body, tuple):
            url = body[0]
            continue
        soup = BeautifulSoup(body, "html.parser")
        for tag in soup(["script", "style", "nav", "footer", "form", "noscript"]):
            tag.decompose()
        return (soup.select_one("article,main") or soup).get_text(" ", strip=True)
    raise ValueError()


if __name__ == "__main__":
    if sys.platform == "linux":
        import resource

        resource.setrlimit(resource.RLIMIT_AS, (400000000, 400000000))
    data = sys.stdin.buffer.read()
    text = page(data.decode()) if sys.argv[1] == "url" else document(sys.argv[1], data)
    if "\0" in text or not text.strip() or len(text) > 50000:
        raise ValueError()
    sys.stdout.buffer.write(text.strip().encode())
