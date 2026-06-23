import React, { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000/api";
const money = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });

function normalizeRussianPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) return `+7${digits.slice(1)}`;
  if (digits.length === 11 && digits.startsWith("7")) return `+${digits}`;
  if (digits.length === 10 && digits.startsWith("9")) return `+7${digits}`;
  return "";
}

function formatRussianPhoneInput(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("8")) digits = `7${digits.slice(1)}`;
  if (!digits.startsWith("7") && digits.startsWith("9")) digits = `7${digits}`;
  digits = digits.slice(0, 11);

  if (!digits) return "";
  if (digits[0] !== "7") return digits;

  const code = digits.slice(1, 4);
  const first = digits.slice(4, 7);
  const second = digits.slice(7, 9);
  const third = digits.slice(9, 11);

  let formatted = "+7";
  if (code) formatted += ` (${code}`;
  if (code.length === 3) formatted += ")";
  if (first) formatted += ` ${first}`;
  if (second) formatted += `-${second}`;
  if (third) formatted += `-${third}`;
  return formatted;
}

function formatRussianPhoneChange(value, previousValue) {
  const digits = String(value || "").replace(/\D/g, "");
  const isDeleting = String(value || "").length < String(previousValue || "").length;

  if (isDeleting) return value;
  return formatRussianPhoneInput(value);
}

async function request(path, options = {}) {
  const token = localStorage.getItem("kodokushi_token");
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Ошибка запроса" }));
    throw new Error(error.message || "Ошибка запроса");
  }

  if (response.status === 204) return null;
  return response.json();
}

function Field({ label, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

function Textarea({ label, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea {...props} />
    </label>
  );
}

function ProductImage({ src, alt, className = "" }) {
  const [broken, setBroken] = useState(!src);

  if (broken) {
    return (
      <div className={`imageFallback ${className}`} role="img" aria-label={alt}>
        <span>Kodokushi</span>
        <strong>{alt}</strong>
      </div>
    );
  }

  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />;
}

function Header({ view, setView, cartCount, user, onLogout, theme, toggleTheme }) {
  return (
    <header className="topbar">
      <button className="brand" onClick={() => setView("shop")} aria-label="Kodokushi">
        <span className="brandMark">K</span>
        <span>
          <strong>Kodokushi</strong>
          <small>защитная одежда</small>
        </span>
      </button>
      <nav className="nav">
        <button className={view === "shop" ? "active" : ""} onClick={() => setView("shop")}>Каталог</button>
        <button className={view === "cart" || view === "checkout" ? "active" : ""} onClick={() => setView("cart")}>Корзина {cartCount ? `(${cartCount})` : ""}</button>
        {user?.role === "admin" && <button className={view === "admin" ? "active" : ""} onClick={() => setView("admin")}>Админ-панель</button>}
      </nav>
      <div className="account">
        <button className="themeToggle" onClick={toggleTheme} title="Сменить тему">
          {theme === "dark" ? "Светлая" : "Темная"}
        </button>
        {user ? (
          <>
            <button className="accountName" onClick={() => setView("profile")} title="Открыть профиль">
              {user.name}
            </button>
            <button className="ghost" onClick={onLogout}>Выйти</button>
          </>
        ) : (
          <button className="primary" onClick={() => setView("auth")}>Войти</button>
        )}
      </div>
    </header>
  );
}

function Footer({ setView }) {
  return (
    <footer className="siteFooter">
      <div>
        <strong>Kodokushi</strong>
        <p>Интернет-магазин защитной одежды, разработанный в рамках дипломного проекта для ФГАНУ «НИИ “Спецвузавтоматика”», г. Ростов-на-Дону.</p>
      </div>
      <div>
        <h3>Разделы</h3>
        <button onClick={() => setView("shop")}>Каталог</button>
        <button onClick={() => setView("cart")}>Корзина</button>
        <button onClick={() => setView("profile")}>Профиль</button>
      </div>
      <div>
        <h3>Информация</h3>
        <span>ИП Потанин Александр Алексеевич</span>
        <span>ИНН 616812947305</span>
        <span>ОГРНИП 326619600148572</span>
        <span>Адрес: 344000, г. Ростов-на-Дону, ул. Текучева, 139</span>
      </div>
      <div>
        <h3>Контакты</h3>
        <span>+7 (928) 416-27-35</span>
        <span>info@kodokushi-store.ru</span>
        <span>Пн-Пт: 10:00-18:00</span>
        <span>Дипломный проект, 2026</span>
      </div>
    </footer>
  );
}

function ProductCard({ product, onAdd, onOpen }) {
  const [size, setSize] = useState(product.sizes[0]);

  return (
    <article className="productCard">
      <button className="imageButton" onClick={() => onOpen(product.id)} aria-label={`Открыть ${product.title}`}>
        <ProductImage src={product.image} alt={product.title} />
      </button>
      <div className="productBody">
        <div className="productMeta">
          <span>{product.category}</span>
          <span>В наличии: {product.stock} шт.</span>
        </div>
        <h3>{product.title}</h3>
        <p>{product.description}</p>
        <div className="tags">
          <span>{product.color}</span>
          <span>{product.protection}</span>
        </div>
        <div className="buyLine">
          <strong>{money.format(product.price)}</strong>
          <select value={size} onChange={(event) => setSize(event.target.value)} aria-label="Размер">
            {product.sizes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="cardActions">
          <button className="ghost" onClick={() => onOpen(product.id)}>Подробнее</button>
          <button className="primary" onClick={() => onAdd(product, size)}>В корзину</button>
        </div>
      </div>
    </article>
  );
}

function Shop({ products, meta, filters, setFilters, onAdd, onOpen }) {
  return (
    <main>
      <section className="hero">
        <div>
          <p className="eyebrow">Ростов-на-Дону / ФГАНУ НИИ Спецвузавтоматика</p>
          <h1>Kodokushi</h1>
          <p>Интернет-магазин авторской защитной одежды с каталогом, заказами, личным кабинетом и административной панелью.</p>
        </div>
      </section>

      <section className="toolbar" aria-label="Фильтры каталога">
        <input
          value={filters.query}
          placeholder="Поиск по каталогу"
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
        />
        <select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
          <option value="">Все категории</option>
          {meta.categories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <select value={filters.size} onChange={(event) => setFilters({ ...filters, size: event.target.value })}>
          <option value="">Все размеры</option>
          {meta.sizes.map((size) => <option key={size}>{size}</option>)}
        </select>
      </section>

      <section className="grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={onAdd} onOpen={onOpen} />
        ))}
      </section>
    </main>
  );
}

function ProductDetails({ product, onBack, onAdd }) {
  const [size, setSize] = useState(product?.sizes?.[0] || "M");

  if (!product) {
    return (
      <main className="panel">
        <h2>Товар не найден</h2>
        <button className="primary" onClick={onBack}>Вернуться в каталог</button>
      </main>
    );
  }

  return (
    <main className="productPage">
      <button className="ghost backButton" onClick={onBack}>Назад в каталог</button>
      <section className="productDetails">
        <ProductImage className="detailsImage" src={product.image} alt={product.title} />
        <div className="detailsText">
          <p className="eyebrow">{product.category}</p>
          <h1>{product.title}</h1>
          <p>{product.description}</p>
          <div className="detailStats">
            <div><span>Цена</span><strong>{money.format(product.price)}</strong></div>
            <div><span>Цвет</span><strong>{product.color}</strong></div>
            <div><span>Остаток</span><strong>{product.stock} шт.</strong></div>
            <div><span>Материал</span><strong>{product.material || "уточняется"}</strong></div>
          </div>
          <div className="tags">
            <span>{product.protection}</span>
            {(product.features || []).map((feature) => <span key={feature}>{feature}</span>)}
          </div>
          <div className="detailsBuy">
            <select value={size} onChange={(event) => setSize(event.target.value)} aria-label="Размер">
              {product.sizes.map((item) => <option key={item}>{item}</option>)}
            </select>
            <button className="primary" onClick={() => onAdd(product, size)}>Добавить в корзину</button>
          </div>
          <p className="imageSource">Фото товара: {product.imageSource || "ссылка указана в базе данных MongoDB"}</p>
        </div>
      </section>
    </main>
  );
}

function Cart({ cart, updateCart, products, user, setView, showToast }) {
  const rows = cart.map((item) => ({
    ...item,
    product: products.find((product) => product.id === item.productId)
  })).filter((item) => item.product);

  const total = rows.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  function changeQuantity(productId, size, quantity) {
    updateCart(cart.map((item) => item.productId === productId && item.size === size ? { ...item, quantity } : item));
  }

  function removeItem(productId, size) {
    updateCart(cart.filter((item) => !(item.productId === productId && item.size === size)));
  }

  function goToCheckout() {
    if (cart.length === 0) {
      showToast("Корзина пуста. Добавьте товар из каталога.");
      return;
    }
    if (rows.length === 0) {
      showToast("Товары еще загружаются. Подождите пару секунд и попробуйте снова.");
      return;
    }
    setView(user ? "checkout" : "auth");
  }

  return (
    <main className="cartPage">
      <section className="panel">
        <h2>Корзина</h2>
        {rows.length === 0 && <p className="muted">Корзина пуста</p>}
        {rows.map((item) => (
          <div className="cartRow" key={`${item.productId}-${item.size}`}>
            <ProductImage src={item.product.image} alt={item.product.title} />
            <div>
              <strong>{item.product.title}</strong>
              <span>Размер {item.size} / {money.format(item.product.price)}</span>
            </div>
            <input
              type="number"
              min="1"
              value={item.quantity}
              onChange={(event) => changeQuantity(item.productId, item.size, Number(event.target.value))}
            />
            <button className="ghost" onClick={() => removeItem(item.productId, item.size)}>Удалить</button>
          </div>
        ))}
        <div className="total">Итого: {money.format(total)}</div>
        <div className="cartActions">
          <button className="ghost" onClick={() => setView("shop")}>Продолжить покупки</button>
          <button className="primary" onClick={goToCheckout}>Перейти к оформлению</button>
        </div>
      </section>
    </main>
  );
}

function Checkout({ cart, updateCart, products, user, setView, refreshOrders, setPaymentOrder }) {
  const [customer, setCustomer] = useState({ name: user?.name || "", phone: "", city: "Ростов-на-Дону", address: "" });
  const [message, setMessage] = useState("");

  const rows = cart.map((item) => ({
    ...item,
    product: products.find((product) => product.id === item.productId)
  })).filter((item) => item.product);

  const total = rows.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  async function submitOrder(event) {
    event.preventDefault();
    setMessage("");

    if (!user) {
      setView("auth");
      return;
    }

    if (!rows.length) {
      setMessage("Корзина пуста. Добавьте товар перед оформлением.");
      return;
    }

    const normalizedPhone = normalizeRussianPhone(customer.phone);
    if (!normalizedPhone) {
      setMessage("Введите российский номер телефона: +7XXXXXXXXXX или 8XXXXXXXXXX.");
      return;
    }

    try {
      const order = await request("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer: { ...customer, phone: normalizedPhone },
          items: rows.map(({ productId, size, quantity }) => ({ productId, size, quantity }))
        })
      });
      updateCart([]);
      await refreshOrders();
      setPaymentOrder(order);
      setView("payment");
    } catch (error) {
      setMessage(error.message);
    }
  }

  if (!user) {
    return (
      <main className="checkoutPage">
        <section className="panel">
          <h2>Оформление заказа</h2>
          <p className="muted">Войдите в аккаунт, чтобы оформить заказ.</p>
          <button className="primary" onClick={() => setView("auth")}>Войти</button>
        </section>
      </main>
    );
  }

  return (
    <main className="checkoutPage">
      <section className="panel checkoutSummary">
        <h2>Ваш заказ</h2>
        {rows.length === 0 && <p className="muted">Корзина пуста</p>}
        {rows.map((item) => (
          <div className="checkoutItem" key={`${item.productId}-${item.size}`}>
            <ProductImage src={item.product.image} alt={item.product.title} />
            <div>
              <strong>{item.product.title}</strong>
              <span>Размер {item.size}, {item.quantity} шт.</span>
            </div>
            <strong>{money.format(item.product.price * item.quantity)}</strong>
          </div>
        ))}
        <div className="total">Итого: {money.format(total)}</div>
        <button className="ghost wide" onClick={() => setView("cart")}>Вернуться в корзину</button>
      </section>
      <form className="panel" onSubmit={submitOrder}>
        <h2>Оформление заказа</h2>
        <Field label="Имя" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} />
        <Field
          label="Телефон"
          type="tel"
          placeholder="+7 (999) 123-45-67"
          value={customer.phone}
          onChange={(event) => setCustomer({ ...customer, phone: formatRussianPhoneChange(event.target.value, customer.phone) })}
          onBlur={(event) => setCustomer({ ...customer, phone: formatRussianPhoneInput(event.target.value) })}
        />
        <Field label="Город" value={customer.city} onChange={(event) => setCustomer({ ...customer, city: event.target.value })} />
        <Field label="Адрес" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} />
        <button className="primary wide" disabled={!rows.length}>Оформить заказ</button>
        {message && <p className="notice">{message}</p>}
      </form>
    </main>
  );
}

function Payment({ order, setView, showToast }) {
  const [method, setMethod] = useState("demo");
  const [card, setCard] = useState({ number: "", name: "", date: "", cvv: "" });
  const [message, setMessage] = useState("");

  if (!order) {
    return (
      <main className="paymentPage">
        <section className="panel">
          <h2>Оплата заказа</h2>
          <p className="muted">Сначала оформите заказ, чтобы перейти к оплате.</p>
          <button className="primary" onClick={() => setView("cart")}>Вернуться в корзину</button>
        </section>
      </main>
    );
  }

  function submitPayment(event) {
    event.preventDefault();
    setMessage("");

    if (method === "robokassa") {
      setView("robokassa-demo");
      return;
    }

    if (method === "demo") {
      const digits = card.number.replace(/\D/g, "");
      if (digits.length < 16 || !card.name || !card.date || card.cvv.length < 3) {
        setMessage("Заполните данные демо-карты.");
        return;
      }
    }

    showToast(method === "cash" ? "Оплата при получении подтверждена" : "Демо-оплата прошла успешно");
    setView("profile");
  }

  return (
    <main className="paymentPage">
      <section className="panel paymentSummary">
        <h2>Оплата заказа</h2>
        <div className="paymentTotal">
          <span>К оплате</span>
          <strong>{money.format(order.total)}</strong>
        </div>
        <div className="orderMini">
          <span>Номер заказа</span>
          <strong>{order.id.slice(-6).toUpperCase()}</strong>
        </div>
        <div className="orderMini">
          <span>Статус</span>
          <strong>Ожидает оплаты</strong>
        </div>
      </section>

      <form className="panel" onSubmit={submitPayment}>
        <h2>Способ оплаты</h2>
        <div className="paymentMethods">
          <button type="button" className={method === "demo" ? "active" : ""} onClick={() => setMethod("demo")}>Демо-карта</button>
          <button type="button" className={method === "robokassa" ? "active" : ""} onClick={() => setMethod("robokassa")}>Robokassa демо</button>
          <button type="button" className={method === "cash" ? "active" : ""} onClick={() => setMethod("cash")}>При получении</button>
        </div>

        {method === "demo" ? (
          <>
            <Field
              label="Номер демо-карты"
              inputMode="numeric"
              placeholder="0000 0000 0000 0000"
              value={card.number}
              onChange={(event) => setCard({ ...card, number: event.target.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ") })}
            />
            <Field label="Имя на карте" value={card.name} onChange={(event) => setCard({ ...card, name: event.target.value.toUpperCase() })} />
            <div className="paymentFields">
              <Field label="Срок" placeholder="12/28" value={card.date} onChange={(event) => setCard({ ...card, date: event.target.value.slice(0, 5) })} />
              <Field label="CVV" type="password" inputMode="numeric" value={card.cvv} onChange={(event) => setCard({ ...card, cvv: event.target.value.replace(/\D/g, "").slice(0, 3) })} />
            </div>
          </>
        ) : method === "robokassa" ? (
          <p className="muted">Откроется внутренний демонстрационный платежный шлюз Robokassa Demo. Реальные деньги не списываются.</p>
        ) : (
          <p className="muted">Оплата будет выполнена при получении заказа. Для дипломного проекта этот вариант фиксирует выбор способа оплаты.</p>
        )}

        <button className="primary wide">
          {method === "demo" && "Оплатить демо-картой"}
          {method === "robokassa" && "Перейти к Robokassa demo"}
          {method === "cash" && "Подтвердить оплату при получении"}
        </button>
        {message && <p className="notice error">{message}</p>}
      </form>
    </main>
  );
}

function RobokassaDemo({ order, setView, showToast }) {
  const [card, setCard] = useState({ number: "", date: "", cvv: "" });
  const [message, setMessage] = useState("");
  const [paid, setPaid] = useState(false);

  if (!order) {
    return (
      <main className="robokassaPage">
        <section className="robokassaBox">
          <h2>Robokassa Demo</h2>
          <p>Нет заказа для оплаты.</p>
          <button className="primary" onClick={() => setView("cart")}>Вернуться в корзину</button>
        </section>
      </main>
    );
  }

  function pay(event) {
    event.preventDefault();
    setMessage("");

    const digits = card.number.replace(/\D/g, "");
    if (digits.length < 16 || card.date.length < 5 || card.cvv.length < 3) {
      setMessage("Введите данные тестовой карты.");
      return;
    }

    setPaid(true);
    showToast("Robokassa Demo: платеж выполнен");
    window.setTimeout(() => setView("profile"), 1800);
  }

  return (
    <main className="robokassaPage">
      <section className="robokassaBox">
        <div className="robokassaHeader">
          <strong>ROBOKASSA</strong>
          <span>DEMO PAYMENT GATEWAY</span>
        </div>

        {paid ? (
          <div className="paymentSuccess">
            <strong>Платеж успешно выполнен</strong>
            <p>Заказ Kodokushi передан в обработку. Сейчас откроется профиль с историей заказов.</p>
          </div>
        ) : (
          <>
            <div className="robokassaOrder">
              <div>
                <span>Магазин</span>
                <strong>Kodokushi Store</strong>
              </div>
              <div>
                <span>Заказ</span>
                <strong>{order.id.slice(-6).toUpperCase()}</strong>
              </div>
              <div>
                <span>Сумма</span>
                <strong>{money.format(order.total)}</strong>
              </div>
            </div>

            <div className="robokassaItems">
              {order.items.map((item) => (
                <div key={`${item.productId}-${item.size}`}>
                  <span>{item.title}</span>
                  <span>{item.quantity} шт. / размер {item.size}</span>
                  <strong>{money.format(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <form onSubmit={pay} className="robokassaForm">
              <Field
                label="Тестовая карта"
                placeholder="0000 0000 0000 0000"
                value={card.number}
                onChange={(event) => setCard({ ...card, number: event.target.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ") })}
              />
              <div className="paymentFields">
                <Field label="Срок" placeholder="12/28" value={card.date} onChange={(event) => setCard({ ...card, date: event.target.value.slice(0, 5) })} />
                <Field label="CVV" type="password" value={card.cvv} onChange={(event) => setCard({ ...card, cvv: event.target.value.replace(/\D/g, "").slice(0, 3) })} />
              </div>
              <button className="primary wide">Оплатить через Robokassa Demo</button>
              <button type="button" className="ghost wide" onClick={() => setView("payment")}>Назад к способам оплаты</button>
              {message && <p className="notice error">{message}</p>}
            </form>
          </>
        )}
      </section>
    </main>
  );
}

function Auth({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    try {
      const data = await request(mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST",
        body: JSON.stringify(form)
      });
      onAuth(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <main className="authWrap">
      <form className="panel authPanel" onSubmit={submit}>
        <div className="segmented">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Вход</button>
          <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Регистрация</button>
        </div>
        {mode === "register" && <Field label="Имя" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />}
        <Field label="Почта" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        <Field label="Пароль" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
        <button className="primary wide">{mode === "login" ? "Войти" : "Создать аккаунт"}</button>
        <p className="muted compact">Администратор: admin@kodokushi.ru / admin123</p>
        {message && <p className="notice error">{message}</p>}
      </form>
    </main>
  );
}

function Profile({ user, orders, setView }) {
  if (!user) {
    return (
      <main className="panel">
        <h2>Профиль</h2>
        <p className="muted">Войдите в аккаунт, чтобы видеть историю заказов.</p>
        <button className="primary" onClick={() => setView("auth")}>Войти</button>
      </main>
    );
  }

  return (
    <main className="profilePage">
      <section className="panel">
        <h2>Личный кабинет</h2>
        <div className="profileLine">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
          <span>{user.role === "admin" ? "Администратор" : "Покупатель"}</span>
        </div>
      </section>
      <section className="panel">
        <h2>История заказов</h2>
        <div className="orders">
          {orders.length === 0 && <p className="muted">Заказов пока нет. После оформления они появятся здесь.</p>}
          {orders.map((order) => (
            <article className="order orderDetailed" key={order.id}>
              <div className="orderHeader">
                <div>
                  <strong>Заказ {order.id.slice(-6).toUpperCase()}</strong>
                  <span>{new Date(order.createdAt).toLocaleString("ru-RU")}</span>
                </div>
                <span>{order.status}</span>
                <strong>{money.format(order.total)}</strong>
              </div>
              <div className="orderItems">
                {order.items.map((item) => (
                  <div className="orderItem" key={`${order.id}-${item.productId}-${item.size}`}>
                    <ProductImage src={item.image} alt={item.title} />
                    <span>{item.title}</span>
                    <span>Размер {item.size}</span>
                    <span>{item.quantity} шт.</span>
                    <strong>{money.format(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function Admin({ products, orders, users, meta, reload }) {
  const emptyProduct = {
    title: "",
    category: "Аксессуары",
    price: "",
    stock: "",
    sizes: "M,L,XL",
    color: "",
    protection: "",
    image: "",
    imageSource: "Добавлено администратором",
    material: "",
    features: "",
    description: ""
  };
  const [form, setForm] = useState(emptyProduct);
  const [message, setMessage] = useState("");
  const [editingProductId, setEditingProductId] = useState("");

  function productToForm(product) {
    setEditingProductId(product.id);
    setForm({
      title: product.title || "",
      category: product.category || "Аксессуары",
      price: product.price || "",
      stock: product.stock || "",
      sizes: (product.sizes || []).join(","),
      color: product.color || "",
      protection: product.protection || "",
      image: product.image || "",
      imageSource: product.imageSource || "Добавлено администратором",
      material: product.material || "",
      features: (product.features || []).join(","),
      description: product.description || ""
    });
    setMessage("Товар открыт для редактирования");
  }

  function resetProductForm() {
    setEditingProductId("");
    setForm(emptyProduct);
    setMessage("");
  }

  async function saveProduct(event) {
    event.preventDefault();
    setMessage("");
    const payload = {
      ...form,
      sizes: form.sizes.split(",").map((size) => size.trim()).filter(Boolean),
      features: form.features.split(",").map((feature) => feature.trim()).filter(Boolean)
    };

    try {
      await request(editingProductId ? `/admin/products/${editingProductId}` : "/admin/products", {
        method: editingProductId ? "PATCH" : "POST",
        body: JSON.stringify(payload)
      });
      setForm(emptyProduct);
      setEditingProductId("");
      await reload();
      setMessage(editingProductId ? "Товар обновлен в MongoDB" : "Товар добавлен в MongoDB");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateOrder(id, status) {
    await request(`/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    await reload();
  }

  async function removeProduct(id) {
    await request(`/admin/products/${id}`, { method: "DELETE" });
    await reload();
  }

  return (
    <main className="adminGrid">
      <form className="panel" onSubmit={saveProduct}>
        <h2>{editingProductId ? "Редактирование товара" : "Новый товар"}</h2>
        <Field label="Название" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <label className="field">
          <span>Категория</span>
          <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
            {meta.categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <Field label="Цена" type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
        <Field label="Остаток" type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} />
        <Field label="Размеры через запятую" value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} />
        <Field label="Цвет" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} />
        <Field label="Защитные свойства" value={form.protection} onChange={(event) => setForm({ ...form, protection: event.target.value })} />
        <Field label="Материал" value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} />
        <Field label="Особенности через запятую" value={form.features} onChange={(event) => setForm({ ...form, features: event.target.value })} />
        <Field label="URL изображения" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} />
        <Field label="Источник изображения" value={form.imageSource} onChange={(event) => setForm({ ...form, imageSource: event.target.value })} />
        <Textarea label="Описание" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        <div className="formActions">
          <button className="primary wide">{editingProductId ? "Сохранить изменения" : "Добавить"}</button>
          {editingProductId && <button type="button" className="ghost wide" onClick={resetProductForm}>Отменить редактирование</button>}
        </div>
        {message && <p className="notice">{message}</p>}
      </form>
      <section className="panel">
        <h2>Товары в MongoDB</h2>
        <div className="adminList">
          {products.map((product) => (
            <div className="adminItem" key={product.id}>
              <span>{product.title}</span>
              <strong>{money.format(product.price)}</strong>
              <button className="ghost" onClick={() => productToForm(product)}>Редактировать</button>
              <button className="ghost" onClick={() => removeProduct(product.id)}>Удалить</button>
            </div>
          ))}
        </div>
      </section>
      <section className="panel widePanel">
        <h2>База данных MongoDB</h2>
        <div className="dbStats">
          <div><span>Коллекция users</span><strong>{users.length}</strong></div>
          <div><span>Коллекция products</span><strong>{products.length}</strong></div>
          <div><span>Коллекция orders</span><strong>{orders.length}</strong></div>
        </div>
        <h3>Зарегистрированные пользователи</h3>
        <div className="dbTable">
          <div className="dbRow dbHead">
            <span>Имя</span>
            <span>Почта</span>
            <span>Роль</span>
            <span>Дата регистрации</span>
          </div>
          {users.map((item) => (
            <div className="dbRow" key={item.id}>
              <span>{item.name}</span>
              <span>{item.email}</span>
              <span>{item.role === "admin" ? "Администратор" : "Покупатель"}</span>
              <span>{new Date(item.createdAt).toLocaleString("ru-RU")}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="panel widePanel">
        <h2>Заказы</h2>
        <div className="orders">
          {orders.length === 0 && <p className="muted">Заказов пока нет</p>}
          {orders.map((order) => (
            <article className="order" key={order.id}>
              <div>
                <strong>{order.customer.name}</strong>
                <span>{order.customer.phone || "телефон не указан"}</span>
              </div>
              <span>{money.format(order.total)}</span>
              <select value={order.status} onChange={(event) => updateOrder(order.id, event.target.value)}>
                <option>Новый</option>
                <option>В работе</option>
                <option>Передан в доставку</option>
                <option>Завершен</option>
              </select>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [view, setView] = useState("shop");
  const [theme, setTheme] = useState(() => localStorage.getItem("kodokushi_theme") || "dark");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ categories: [], sizes: [] });
  const [filters, setFilters] = useState({ query: "", category: "", size: "" });
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("kodokushi_cart") || "[]"));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("kodokushi_user") || "null"));
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [toast, setToast] = useState("");
  const [toastVisible, setToastVisible] = useState(false);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const selectedProduct = useMemo(() => products.find((product) => product.id === selectedProductId), [products, selectedProductId]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("kodokushi_theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }

  function updateCart(nextCart) {
    setCart(nextCart);
    localStorage.setItem("kodokushi_cart", JSON.stringify(nextCart));
  }

  function addToCart(product, size) {
    const existing = cart.find((item) => item.productId === product.id && item.size === size);
    const nextCart = existing
      ? cart.map((item) => item.productId === product.id && item.size === size ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, { productId: product.id, size, quantity: 1 }];
    updateCart(nextCart);
    showToast(`${product.title} добавлен в корзину`);
  }

  function showToast(message) {
    setToast(message);
    setToastVisible(true);
    window.clearTimeout(window.kodokushiToastHideTimer);
    window.clearTimeout(window.kodokushiToastClearTimer);
    window.kodokushiToastHideTimer = window.setTimeout(() => setToastVisible(false), 2600);
    window.kodokushiToastClearTimer = window.setTimeout(() => setToast(""), 3100);
  }

  function openProduct(productId) {
    setSelectedProductId(productId);
    setView("product");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function loadProducts() {
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    setProducts(await request(`/products?${params}`));
  }

  async function loadMeta() {
    setMeta(await request("/meta"));
  }

  async function loadOrders() {
    if (!user) return setOrders([]);
    setOrders(await request("/orders/my"));
  }

  async function loadAdminOrders() {
    if (user?.role !== "admin") return setAdminOrders([]);
    setAdminOrders(await request("/admin/orders"));
  }

  async function loadAdminUsers() {
    if (user?.role !== "admin") return setAdminUsers([]);
    setAdminUsers(await request("/admin/users"));
  }

  async function reloadAll() {
    await Promise.all([loadProducts(), loadOrders(), loadAdminOrders(), loadAdminUsers(), loadMeta()]);
  }

  useEffect(() => {
    loadMeta().catch((error) => setToast(error.message));
  }, []);

  useEffect(() => {
    loadProducts().catch((error) => setToast(error.message));
  }, [filters]);

  useEffect(() => {
    loadOrders().catch(() => {});
    loadAdminOrders().catch(() => {});
    loadAdminUsers().catch(() => {});
  }, [user]);

  function onAuth(data) {
    localStorage.setItem("kodokushi_token", data.token);
    localStorage.setItem("kodokushi_user", JSON.stringify(data.user));
    setUser(data.user);
    setView("shop");
  }

  function logout() {
    localStorage.removeItem("kodokushi_token");
    localStorage.removeItem("kodokushi_user");
    setUser(null);
    setOrders([]);
    setAdminOrders([]);
    setAdminUsers([]);
    setPaymentOrder(null);
    setView("shop");
  }

  return (
    <>
      <Header view={view} setView={setView} cartCount={cartCount} user={user} onLogout={logout} theme={theme} toggleTheme={toggleTheme} />
      {view === "shop" && <Shop products={products} meta={meta} filters={filters} setFilters={setFilters} onAdd={addToCart} onOpen={openProduct} />}
      {view === "product" && <ProductDetails product={selectedProduct} onBack={() => setView("shop")} onAdd={addToCart} />}
      {view === "cart" && <Cart cart={cart} updateCart={updateCart} products={products} user={user} setView={setView} showToast={showToast} />}
      {view === "checkout" && <Checkout cart={cart} updateCart={updateCart} products={products} user={user} setView={setView} refreshOrders={loadOrders} setPaymentOrder={setPaymentOrder} />}
      {view === "payment" && <Payment order={paymentOrder} setView={setView} showToast={showToast} />}
      {view === "robokassa-demo" && <RobokassaDemo order={paymentOrder} setView={setView} showToast={showToast} />}
      {view === "auth" && <Auth onAuth={onAuth} />}
      {view === "profile" && <Profile user={user} orders={orders} setView={setView} />}
      {view === "admin" && user?.role === "admin" && <Admin products={products} orders={adminOrders} users={adminUsers} meta={meta} reload={reloadAll} />}
      <Footer setView={setView} />
      {toast && <div className={`toast ${toastVisible ? "show" : "hide"}`}>{toast}</div>}
    </>
  );
}
