import { useState, useEffect } from "react";
import "../../CSS/cart.css";
import "../../CSS/checkout.css";
import { clearCart } from "../../service/cart.service";
import { createOrder } from "../../service/order.service";
import { createCheckoutSession } from "../../service/payment.service";
import { useNavigate, useLocation } from "react-router-dom";
import Toast from "../../components/Toast";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [pollingSessionId, setPollingSessionId] = useState(null);
  const [paymentChecking, setPaymentChecking] = useState(false);
  const [toast, setToast] = useState({ message: '', type: '' });
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    paymentMethod: "Tiền mặt",
  });

  // Lấy danh sách sản phẩm từ param items (ưu tiên), nếu không có thì lấy từ cart cũ
  useEffect(() => {
    let items = [];
    const params = new URLSearchParams(location.search);
    const encoded = params.get("items");
    if (encoded) {
      try {
        // Giải mã base64 UTF-8 an toàn
        function base64ToUtf8(str) {
          return decodeURIComponent(escape(window.atob(str)));
        }
        items = JSON.parse(base64ToUtf8(decodeURIComponent(encoded)));
      } catch (e) {
        items = [];
      }
    }
    setCart({ items });
    setLoading(false);

    // 🕓 Stripe redirect check
    const sid = params.get("session_id");
    if (sid) setPollingSessionId(sid);

    // Lấy user profile nếu cần
    try {
      const raw = sessionStorage.getItem("user");
      if (raw) {
        const user = JSON.parse(raw);
        const profile = user.profile || user;
        setUserProfile(profile);
        setForm((f) => ({
          ...f,
          name: f.name || profile.name || profile.fullName || "",
          email: f.email || profile.email || user.email || "",
          phone: f.phone || profile.phone || profile.phoneNumber || user.phone || "",
          address:
            f.address ||
            (profile.address
              ? typeof profile.address === "string"
                ? profile.address
                : profile.address.full || ""
              : ""),
        }));
      }
    } catch (err) {}
  }, [location.search]);

  // 🔄 Poll stripe session status
  useEffect(() => {
    if (!pollingSessionId) return;
    let cancelled = false;
    let attempts = 0;
    setPaymentChecking(true);

    const check = async () => {
      attempts++;
      try {
        const res = await fetch(
          `http://localhost:5000/payments/session-status?session_id=${encodeURIComponent(
            pollingSessionId
          )}`
        );
        const data = await res.json();
        const status = data?.status || "unknown";

        if (status === "paid" || status === "succeeded" || data.clearCart) {
          clearCart();
          setCart({ items: [] });
          window.dispatchEvent(new Event("cartUpdated"));

          const rawUser = sessionStorage.getItem("user");
          const parsed = rawUser ? JSON.parse(rawUser) : {};
          const name =
            parsed?.profile?.name || parsed?.name || form.name || "Khách hàng";
          const email =
            parsed?.profile?.email || parsed?.email || form.email || "";

          setOrderSuccess({
            id: pollingSessionId,
            name,
            total: calcTotal(),
            email,
          });

          // remove session_id from URL
          const u = new URL(window.location.href);
          u.searchParams.delete("session_id");
          window.history.replaceState({}, "", u.toString());
          setPaymentChecking(false);
          return;
        }

        if (attempts < 30 && !cancelled) setTimeout(check, 2000);
      } catch (e) {
        if (attempts < 30 && !cancelled) setTimeout(check, 2000);
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [pollingSessionId]);

  // 🧮 Total
  const calcTotal = () =>
    (cart.items || []).reduce((s, it) => s + (it.price || 0) * (it.qty || 1), 0);

  // 🧾 Handle change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  // 💳 Confirm order
  const handleConfirm = async () => {
    const orderInfo = userProfile
      ? {
          name: userProfile.name || userProfile.fullName || form.name,
          email: userProfile.email || form.email,
          phone: userProfile.phone || userProfile.phoneNumber || form.phone,
          address:
            typeof userProfile.address === "string"
              ? userProfile.address
              : userProfile.address?.full || form.address,
        }
      : form;

    if (!orderInfo.name || !orderInfo.email || !orderInfo.phone || !orderInfo.address) {
      setToast({ message: "Vui lòng điền đầy đủ thông tin giao hàng", type: "warning" });
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setToast({ message: "Vui lòng đăng nhập để đặt hàng", type: "warning" });
      navigate("/login");
      return;
    }

    const items = (cart.items || []).map((i) => ({
      productId: i._id,
      name: i.name,
      image: i.image || '',
      price: i.price,
      quantity: i.qty,
    }));

    const payload = {
      items,
      shipping: orderInfo,
      paymentMethod: form.paymentMethod,
      total: calcTotal(),
    };

    setSubmitting(true);
    try {
      if (payload.paymentMethod === "Thẻ") {
        const session = await createCheckoutSession(token, payload);
        if (session?.url) {
          window.location.href = session.url;
          return;
        }
        throw new Error("Không thể tạo phiên thanh toán");
      }

      // Non-card payments: create order immediately (COD, bank transfer, etc.)
      const res = await createOrder(token, payload);
      const orderId = res?.id || res?._id || res?.data?.id || res?.data?._id;

      if (!orderId) {
        setToast({ message: res?.message || "Đặt hàng thất bại", type: "error" });
        return;
      }

      // 🟢 Thành công (COD)
      setOrderSuccess({
        id: orderId,
        name: orderInfo.name,
        total: calcTotal(),
        email: orderInfo.email,
      });
      clearCart();
      setCart({ items: [] });
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (err) {
      console.error("createOrder error", err);
      setToast({ message: err.message || "Lỗi khi đặt hàng", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div>Đang tải đơn hàng...</div>;

  return (
    <div className="container my-5">
      {orderSuccess && (
        <div className="order-success-overlay">
          <div className="order-success-card">
            <div className="tick">✓</div>
            <h3>Thanh toán thành công!</h3>
            <p>
              Cảm ơn <strong>{orderSuccess.name}</strong> đã mua hàng.
            </p>
            <p>Mã đơn: <strong>{orderSuccess.id}</strong></p>
            <p>
              Tổng tiền:{" "}
              <strong>{orderSuccess.total.toLocaleString("vi-VN")}₫</strong>
            </p>
            {orderSuccess.email && (
              <p>
                Email xác nhận sẽ được gửi đến:{" "}
                <strong>{orderSuccess.email}</strong>
              </p>
            )}
            <div className="order-success-actions">
              <button
                className="btn btn-primary"
                onClick={() => {
                  setOrderSuccess(null);
                  navigate("/");
                }}
              >
                Về trang chủ
              </button>
              <button
                className="btn btn-outline-primary"
                onClick={() => {
                  setOrderSuccess(null);
                  navigate("/profile");
                }}
              >
                Xem đơn hàng
              </button>
            </div>
          </div>
        </div>
      )}

      <h2>Thanh toán</h2>
      <div className="row">
        {/* Thông tin giao hàng */}
        <div className="col-md-6">
          <h4>Thông tin người nhận</h4>
          {["name", "email", "phone", "address"].map((f) => (
            <div className="mb-2" key={f}>
              <label className="form-label">
                {f === "name"
                  ? "Họ và tên"
                  : f === "email"
                  ? "Email"
                  : f === "phone"
                  ? "Số điện thoại"
                  : "Địa chỉ"}
              </label>
              {f === "address" ? (
                <textarea
                  name={f}
                  value={form[f]}
                  onChange={handleChange}
                  className="form-control"
                  readOnly={!!userProfile}
                />
              ) : (
                <input
                  name={f}
                  value={form[f]}
                  onChange={handleChange}
                  className="form-control"
                  readOnly={!!userProfile}
                />
              )}
            </div>
          ))}

          <div className="mb-2">
            <label className="form-label">Phương thức thanh toán</label>
            <select
              name="paymentMethod"
              value={form.paymentMethod}
              onChange={handleChange}
              className="form-select"
            >
              <option value="Tiền mặt">Tiền mặt khi nhận hàng (COD)</option>
              <option value="Thẻ">Thẻ (thanh toán online)</option>
            </select>
          </div>

          <div className="d-flex gap-2 mt-3">
            <button
              className="btn btn-primary"
              onClick={handleConfirm}
              disabled={submitting}
            >
              {submitting ? "Đang xử lý..." : "Xác nhận & Thanh toán"}
            </button>
          </div>
        </div>

        {/* Tóm tắt đơn hàng */}
        <div className="col-md-6">
          <h4>Đơn hàng của bạn</h4>
          {cart.items.length === 0 ? (
            <div className="alert alert-info">Không có sản phẩm nào được chọn để thanh toán</div>
          ) : (
            <ul className="list-group checkout-order-list">
              {cart.items.map((it) => (
                <li key={it._id} className="list-group-item d-flex justify-content-between">
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <img className="checkout-thumb" src={it.image} alt={it.name} />
                    <div>
                      <strong>{it.name}</strong>
                      <div>Số lượng: {it.qty}</div>
                    </div>
                  </div>
                  <div>
                    {(it.price * it.qty).toLocaleString("vi-VN")}₫
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 text-end">
            <strong>Tổng cộng: {calcTotal().toLocaleString("vi-VN")}₫</strong>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast.message && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: '' })}
        />
      )}
    </div>
  );
}
