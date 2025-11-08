import React, { useState } from "react";
import { register } from "../../service/auth.service";
import "../../CSS/auth.css";

export default function Register() {
  const [form, setForm] = useState({ username: "", password: "", fullname: "", phone: "", email: "", address: "", role: "user" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      // gửi toàn bộ object form cho service, service sẽ chuẩn hoá body
      const data = await register(form);
      if (data && (data.id || data._id)) {
        setMessage("Đăng ký thành công");
      } else {
        setMessage((data && data.message) || "Lỗi đăng ký");
      }
    } catch (err) {
      setMessage("Lỗi kết nối");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper-alt">
      <div className="auth-split">
          <div className="auth-card-alt">
            <h2 style={{ textAlign: 'center' }}>Đăng ký</h2>
            <form onSubmit={handleSubmit}>
              <input className="auth-input" name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
              <input className="auth-input" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
              <input className="auth-input" name="fullname" placeholder="Họ và tên" value={form.fullname} onChange={handleChange} required />
              <input className="auth-input" name="phone" placeholder="Số điện thoại" value={form.phone} onChange={handleChange} required />
              <input className="auth-input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
              <input className="auth-input" name="address" placeholder="Địa chỉ" value={form.address} onChange={handleChange} required />
              <button className="auth-button" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Đang đăng ký...
                  </>
                ) : 'Đăng ký'}
              </button>
            </form>
            <div className="auth-message" style={{ color: message ? 'green' : 'inherit' }}>{message}</div>
            <a className="auth-link" href="/login">Đã có tài khoản? Đăng nhập</a>
          </div>
        </div>
      </div>
  );
}
