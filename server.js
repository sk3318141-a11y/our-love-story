require("dotenv").config();
const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(ROOT, "uploads");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(ROOT, "public")));
app.use("/uploads", express.static(UPLOAD_DIR));

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { files: 5, fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!["image/jpeg", "image/png"].includes(file.mimetype)) return cb(new Error("Only JPG and PNG photos are allowed."));
    cb(null, true);
  }
});

function razorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Payment gateway is not configured yet. Add Razorpay keys in .env.");
  }
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
}
function readPages() {
  const file = path.join(DATA_DIR, "pages.json");
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return []; }
}
function writePages(pages) {
  fs.writeFileSync(path.join(DATA_DIR, "pages.json"), JSON.stringify(pages, null, 2));
}
function clean(value, max = 500) {
  return String(value || "").trim().slice(0, max);
}

app.post("/api/create-order", async (req, res) => {
  try {
    const { starName } = req.body || {};
    if (!clean(starName, 60)) return res.status(400).json({ error: "Please enter the birthday star's name." });
    const order = await razorpayClient().orders.create({
      amount: 19900, currency: "INR",
      receipt: "ols_" + crypto.randomBytes(6).toString("hex"),
      notes: { product: "Our Love Story birthday page", starName: clean(starName, 60) }
    });
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (err) {
    console.error(err);
    res.status(503).json({ error: err.message || "Could not create payment order." });
  }
});

app.post("/api/verify-payment", upload.array("photos", 5), (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Payment details are missing." });
    }
    const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(razorpay_signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ error: "Payment verification failed. No page was created." });
    }

    const starName = clean(req.body.starName, 60);
    if (!starName) return res.status(400).json({ error: "Birthday star name is required." });
    const reasons = [];
    for (let i = 0; i < 50; i++) {
      const reason = clean(req.body[`reason${i}`], 120);
      if (reason) reasons.push(reason);
    }
    const photoCaptions = [];
    for (let i = 0; i < 5; i++) photoCaptions.push(clean(req.body[`caption${i}`], 80));
    const photos = (req.files || []).map((f, i) => ({
      url: `/uploads/${path.basename(f.filename)}`,
      caption: photoCaptions[i] || ""
    }));
    const id = crypto.randomBytes(9).toString("hex");
    const birthday = clean(req.body.birthday, 10);
    const page = {
      id, starName, age: clean(req.body.age, 3), birthday,
      cake: clean(req.body.cake, 30) || "pink",
      reasons: reasons.slice(0, 50),
      photos,
      letter: clean(req.body.letter, 500),
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      paymentId: razorpay_payment_id
    };
    const pages = readPages();
    pages.push(page);
    writePages(pages);
    res.json({ success: true, url: `${process.env.BASE_URL || `http://localhost:${PORT}`}/p/${id}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create your surprise page." });
  }
});

app.get("/api/page/:id", (req, res) => {
  const page = readPages().find(p => p.id === req.params.id);
  if (!page) return res.status(404).json({ error: "This surprise link is not available." });
  if (new Date(page.expiresAt) < new Date()) return res.status(410).json({ error: "This surprise link has expired." });
  const { paymentId, ...safePage } = page;
  res.json(safePage);
});

app.get("/p/:id", (_req, res) => res.sendFile(path.join(ROOT, "public", "surprise.html")));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: err.message || "Something went wrong." });
});

app.listen(PORT, () => console.log(`Our Love Story running at http://localhost:${PORT}`));
