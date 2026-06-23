import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 4000);
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/kodokushi_store";
const JWT_SECRET = process.env.JWT_SECRET || "kodokushi-demo-secret";
const YOOKASSA_SHOP_ID = process.env.YOOKASSA_SHOP_ID || "";
const YOOKASSA_SECRET_KEY = process.env.YOOKASSA_SECRET_KEY || "";
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `http://127.0.0.1:${PORT}`;
const sizes = ["S", "M", "L", "XL", "XXL"];
const categories = ["Толстовки", "Куртки", "Брюки", "Жилеты", "Аксессуары"];

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    stock: { type: Number, default: 0 },
    sizes: [{ type: String }],
    color: { type: String, default: "Черный" },
    protection: { type: String, default: "Базовая защита" },
    image: { type: String, required: true },
    imageSource: { type: String, default: "Демонстрационное изображение Unsplash" },
    description: { type: String, default: "" },
    material: { type: String, default: "" },
    features: [{ type: String }]
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["customer", "admin"], default: "customer" }
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    customer: {
      name: String,
      phone: String,
      city: String,
      address: String
    },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        title: String,
        price: Number,
        size: String,
        quantity: Number,
        image: String
      }
    ],
    total: { type: Number, required: true },
    status: { type: String, default: "Новый" },
    payment: {
      provider: { type: String, default: "demo" },
      status: { type: String, default: "pending" },
      paymentId: String,
      confirmationUrl: String,
      paidAt: Date
    }
  },
  { timestamps: true }
);

for (const schema of [productSchema, userSchema, orderSchema]) {
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret) => {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.passwordHash;
      return ret;
    }
  });
}

const Product = mongoose.model("Product", productSchema);
const User = mongoose.model("User", userSchema);
const Order = mongoose.model("Order", orderSchema);

const seedProducts = [
  {
    title: "Защитная толстовка Север",
    category: "Толстовки",
    price: 6900,
    stock: 18,
    sizes: ["S", "M", "L", "XL"],
    color: "Графит",
    protection: "Плотный хлопок, усиленные швы",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
    description: "Плотная защитная толстовка для города, учебы, практики и рабочих поездок.",
    material: "Хлопок 80%, полиэстер 20%",
    features: ["усиленная линия плеч", "скрытый внутренний карман", "плотные манжеты"]
  },
  {
    title: "Куртка Шторм",
    category: "Куртки",
    price: 12900,
    stock: 11,
    sizes: ["M", "L", "XL"],
    color: "Черный",
    protection: "Водоотталкивающая ткань",
    image: "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=900&q=80",
    description: "Легкая куртка с защитной пропиткой, регулируемым капюшоном и вентиляционными зонами.",
    material: "Полиэстер с водоотталкивающей обработкой",
    features: ["регулируемый капюшон", "ветрозащитная планка", "карманы на молнии"]
  },
  {
    title: "Брюки Карго-щит",
    category: "Брюки",
    price: 8400,
    stock: 16,
    sizes: ["S", "M", "L", "XL", "XXL"],
    color: "Оливковый",
    protection: "Рипстоп, усиление коленей",
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
    description: "Износостойкие карго-брюки с анатомическим кроем и функциональными карманами.",
    material: "Рипстоп-хлопок",
    features: ["усиленные колени", "шесть карманов", "регулируемый пояс"]
  },
  {
    title: "Жилет Модуль",
    category: "Жилеты",
    price: 7600,
    stock: 9,
    sizes: ["M", "L", "XL"],
    color: "Песочный",
    protection: "Модульная система креплений",
    image: "https://images.unsplash.com/photo-1506629905607-d9d297d6c5c9?auto=format&fit=crop&w=900&q=80",
    description: "Утилитарный жилет с регулируемым объемом, креплениями и закрытыми секциями.",
    material: "Плотный нейлон",
    features: ["регулировка объема", "модульные крепления", "легкий вес"]
  },
  {
    title: "Перчатки Хват",
    category: "Аксессуары",
    price: 3200,
    stock: 24,
    sizes: ["S", "M", "L", "XL"],
    color: "Черный",
    protection: "Противоскользящие вставки",
    image: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=80",
    description: "Защитные перчатки с усилением ладони и плотной фиксацией запястья.",
    material: "Синтетическая кожа, эластичный текстиль",
    features: ["усиленная ладонь", "фиксация запястья", "цепкое покрытие"]
  },
  {
    title: "Маска Фильтр",
    category: "Аксессуары",
    price: 2400,
    stock: 31,
    sizes: ["M", "L"],
    color: "Серый",
    protection: "Сменный фильтрующий слой",
    image: "https://images.unsplash.com/photo-1584634731339-252c581abfc5?auto=format&fit=crop&w=900&q=80",
    description: "Многоразовая защитная маска с мягкой отделкой и регулируемыми ремешками.",
    material: "Многослойный текстиль",
    features: ["сменный фильтр", "мягкая внутренняя отделка", "регулируемые ремешки"]
  }
];

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "1d" });
}

async function seedDatabase() {
  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(seedProducts);
  }

  const admin = await User.findOne({ email: "admin@kodokushi.ru" });
  if (!admin) {
    await User.create({
      name: "Администратор",
      email: "admin@kodokushi.ru",
      passwordHash: await bcrypt.hash("admin123", 10),
      role: "admin"
    });
  }
}

async function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "Нужна авторизация" });

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: "Пользователь не найден" });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Сессия истекла, войдите заново" });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Недостаточно прав" });
  next();
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Kodokushi API", database: "MongoDB" });
});

app.get("/api/meta", async (_req, res) => {
  const dbCategories = await Product.distinct("category");
  res.json({ categories: [...new Set([...categories, ...dbCategories])], sizes });
});

app.get("/api/products", async (req, res) => {
  const query = String(req.query.query || "").trim();
  const category = String(req.query.category || "");
  const size = String(req.query.size || "");
  const filter = {};

  if (category) filter.category = category;
  if (size) filter.sizes = size;
  if (query) {
    filter.$or = [
      { title: { $regex: query, $options: "i" } },
      { description: { $regex: query, $options: "i" } },
      { protection: { $regex: query, $options: "i" } }
    ];
  }

  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json(products);
});

app.get("/api/products/:id", async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Товар не найден" });
  res.json(product);
});

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Заполните все поля" });

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await User.exists({ email: normalizedEmail });
  if (exists) return res.status(409).json({ message: "Почта уже используется" });

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 10),
    role: "customer"
  });

  res.status(201).json({ user, token: signToken(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").trim().toLowerCase() });
  const passwordOk = user ? await bcrypt.compare(password || "", user.passwordHash) : false;

  if (!user || !passwordOk) {
    return res.status(401).json({ message: "Неверная почта или пароль" });
  }

  res.json({ user, token: signToken(user) });
});

app.get("/api/me", auth, (req, res) => {
  res.json(req.user);
});

app.get("/api/orders/my", auth, async (req, res) => {
  const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(orders);
});

app.post("/api/payments/yookassa", auth, async (req, res) => {
  if (!YOOKASSA_SHOP_ID || !YOOKASSA_SECRET_KEY) {
    return res.status(400).json({
      message: "Тестовая ЮKassa не настроена. Добавьте YOOKASSA_SHOP_ID и YOOKASSA_SECRET_KEY в .env или используйте демо-оплату."
    });
  }

  const order = await Order.findOne({ _id: req.body.orderId, userId: req.user.id });
  if (!order) return res.status(404).json({ message: "Заказ не найден" });

  const authHeader = Buffer.from(`${YOOKASSA_SHOP_ID}:${YOOKASSA_SECRET_KEY}`).toString("base64");
  const response = await fetch("https://api.yookassa.ru/v3/payments", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
      "Idempotence-Key": crypto.randomUUID()
    },
    body: JSON.stringify({
      amount: {
        value: order.total.toFixed(2),
        currency: "RUB"
      },
      capture: true,
      confirmation: {
        type: "redirect",
        return_url: `${PUBLIC_BASE_URL}/`
      },
      description: `Заказ Kodokushi ${order.id.slice(-6).toUpperCase()}`
    })
  });

  const payment = await response.json();
  if (!response.ok) {
    return res.status(response.status).json({ message: payment.description || "Не удалось создать платеж ЮKassa" });
  }

  order.payment = {
    provider: "yookassa",
    status: payment.status || "pending",
    paymentId: payment.id,
    confirmationUrl: payment.confirmation?.confirmation_url || ""
  };
  await order.save();

  res.json({
    paymentId: payment.id,
    status: payment.status,
    confirmationUrl: payment.confirmation?.confirmation_url
  });
});

app.post("/api/payments/robokassa-demo", auth, async (req, res) => {
  const order = await Order.findOne({ _id: req.body.orderId, userId: req.user.id });
  if (!order) return res.status(404).json({ message: "Заказ не найден" });

  order.payment = {
    provider: "robokassa-demo",
    status: "redirected",
    confirmationUrl: "https://docs.robokassa.ru/demoshop/"
  };
  await order.save();

  res.json({
    status: "redirected",
    confirmationUrl: "https://docs.robokassa.ru/demoshop/"
  });
});

app.post("/api/orders", auth, async (req, res) => {
  const { items, customer } = req.body;
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: "Корзина пуста" });

  const orderItems = [];
  for (const item of items) {
    const product = await Product.findById(item.productId);
    if (!product) return res.status(404).json({ message: "Один из товаров не найден" });

    orderItems.push({
      productId: product.id,
      title: product.title,
      price: product.price,
      size: item.size,
      quantity: Math.max(1, Number(item.quantity || 1)),
      image: product.image
    });
  }

  const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = await Order.create({
    userId: req.user.id,
    customer: {
      name: customer?.name || req.user.name,
      phone: customer?.phone || "",
      city: customer?.city || "Ростов-на-Дону",
      address: customer?.address || ""
    },
    items: orderItems,
    total,
    status: "Новый"
  });

  res.status(201).json(order);
});

app.get("/api/admin/orders", auth, adminOnly, async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});

app.get("/api/admin/users", auth, adminOnly, async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
});

app.get("/api/admin/database", auth, adminOnly, async (_req, res) => {
  const [users, products, orders] = await Promise.all([
    User.find().sort({ createdAt: -1 }),
    Product.find().sort({ createdAt: -1 }),
    Order.find().sort({ createdAt: -1 })
  ]);

  res.json({
    database: "kodokushi_store",
    collections: {
      users,
      products,
      orders
    },
    counts: {
      users: users.length,
      products: products.length,
      orders: orders.length
    }
  });
});

app.patch("/api/admin/orders/:id", auth, adminOnly, async (req, res) => {
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) return res.status(404).json({ message: "Заказ не найден" });
  res.json(order);
});

app.post("/api/admin/products", auth, adminOnly, async (req, res) => {
  const product = await Product.create({
    title: req.body.title || "Новый товар",
    category: req.body.category || "Аксессуары",
    price: Number(req.body.price || 0),
    stock: Number(req.body.stock || 0),
    sizes: Array.isArray(req.body.sizes) ? req.body.sizes : ["M", "L"],
    color: req.body.color || "Черный",
    protection: req.body.protection || "Базовая защита",
    image: req.body.image || seedProducts[0].image,
    imageSource: req.body.imageSource || "Добавлено администратором",
    description: req.body.description || "",
    material: req.body.material || "",
    features: Array.isArray(req.body.features) ? req.body.features : []
  });
  res.status(201).json(product);
});

app.patch("/api/admin/products/:id", auth, adminOnly, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!product) return res.status(404).json({ message: "Товар не найден" });
  res.json(product);
});

app.delete("/api/admin/products/:id", auth, adminOnly, async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Товар не найден" });
  res.status(204).end();
});

const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));
app.use(async (req, res, next) => {
  if (req.method !== "GET") return next();
  try {
    await fs.access(path.join(distPath, "index.html"));
    res.sendFile(path.join(distPath, "index.html"));
  } catch {
    next();
  }
});

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(async () => {
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`Kodokushi API: http://127.0.0.1:${PORT}`);
      console.log(`MongoDB: ${MONGO_URI}`);
    });
  })
  .catch((error) => {
    console.error("Не удалось подключиться к MongoDB.");
    console.error("Проверьте, что MongoDB запущена, или задайте MONGO_URI в файле .env.");
    console.error(error.message);
    process.exit(1);
  });
