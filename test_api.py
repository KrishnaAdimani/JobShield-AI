import os
import io
import zipfile
import unittest

os.environ.update(DATABASE_URL="sqlite://", PRODUCTION="0", SMTP_HOST="")
from server import app, init, db, User, sign
from engine import warnings
from reportlab.pdfgen.canvas import Canvas

app.config.update(TESTING=True)


class Test(unittest.TestCase):
    def test_flow(self):
        with app.app_context():
            init()
        c = app.test_client()
        h = {"X-JobShield": "1"}

        def post(path, **kw):
            r = c.post("/api/" + path, json=kw, headers=h)
            self.assertEqual(r.status_code, 200, r.data[:120])
            return r.json

        data = dict(
            description="No interview required. Pay a registration fee now to get hired."
        )
        self.assertEqual(c.post("/api/analyze", json=data).status_code, 403)
        self.assertFalse(warnings("No registration fee. We never request an OTP.", ""))
        self.assertIn("Upfront fee", post("analyze", **data)["flags"])
        self.assertEqual(c.get("/api/dashboard").status_code, 401)
        cred = dict(email="test@example.com", password="abcdefgh123456")
        post("auth/register", **cred)
        self.assertEqual(c.get("/api/admin").status_code, 403)
        post("auth/logout")
        post("auth/login", **cred)
        self.assertEqual(c.get("/api/dashboard").json, [])
        r = post("analyze", **data, save="yes", profile="Yes", logo="No")
        self.assertEqual(len(r["scores"]), 2)
        self.assertEqual(len(c.get("/api/history").json), 1)
        path = "/api/report/" + r["id"]
        self.assertTrue(c.get(path).data.startswith(b"%PDF"))
        self.assertEqual(app.test_client().get(path).status_code, 401)
        self.assertEqual(
            c.delete("/api/history/" + r["id"], headers=h).status_code, 200
        )
        self.assertEqual(c.get("/api/history").json, [])
        self.assertEqual(
            c.post(
                "/api/upload",
                headers=h,
                data={"file": (io.BytesIO(b"bad pdf"), "x.pdf")},
            ).status_code,
            422,
        )
        self.assertEqual(
            c.post(
                "/api/upload",
                headers=h,
                data={"file": (io.BytesIO(b"x" * (10 * 1024**2 + 1)), "x.txt")},
            ).status_code,
            400,
        )
        self.assertEqual(
            c.post(
                "/api/feedback",
                headers={**h, "Origin": "https://other.example"},
                json={"message": "invalid"},
            ).status_code,
            403,
        )
        self.assertEqual(
            c.post(
                "/api/analyze-url", json={"url": "https://127.0.0.1"}, headers=h
            ).status_code,
            422,
        )
        for kind in ("txt", "pdf", "docx"):
            f = io.BytesIO()
            if kind == "txt":
                f.write(b"Engineer")
            if kind == "pdf":
                p = Canvas(f)
                p.drawString(80, 500, "Engineer")
                p.save()
            if kind == "docx":
                with zipfile.ZipFile(f, "w") as z:
                    z.writestr(
                        "word/document.xml",
                        '<w:document xmlns:w="urn:word"><w:t>Engineer</w:t></w:document>',
                    )
            f.seek(0)
            res = c.post("/api/upload", headers=h, data={"file": (f, "job." + kind)})
            self.assertIn("Engineer", res.json.get("description", ""), res.data)
        post("feedback", message="testing")
        post("auth/change", current=cred["password"], password="newpassword123")
        with app.app_context():
            u = User.query.first()
            u.admin = True
            token = sign.dumps([u.id, u.nonce], salt="reset")
            db.session.commit()
        self.assertEqual(c.get("/api/admin").status_code, 200)
        post("auth/reset", token=token, password=cred["password"])
        post("auth/delete", current=cred["password"])
        self.assertEqual(c.get("/api/me").json, {})


if __name__ == "__main__":
    unittest.main()
