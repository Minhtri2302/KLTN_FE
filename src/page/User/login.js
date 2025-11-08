import React, { useState } from "react";
import { useNavigate, useLocation } from 'react-router-dom';
import { login } from "../../service/auth.service";
import "../../CSS/auth.css";

export default function Login({ onAuth }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const data = await login(form.username, form.password);
      if (data.token) {
        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("user", JSON.stringify(data.user));
        setMessage("Đăng nhập thành công");
        if (onAuth) onAuth(data.user);
        if (data.user && data.user.role === 'admin') {
          navigate('/admin', { replace: true });
        } else {
          const from = location.state && location.state.from ? location.state.from : '/';
          navigate(from, { replace: true });
        }
      } else {
        setMessage(data.message || "Lỗi đăng nhập");
      }
    } catch (err) {
      setMessage("Lỗi kết nối");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper-alt auth-hero">
      <div className="auth-split">
          <div className="auth-card-alt">
            <h2 style={{ textAlign: 'center' }}>Đăng nhập</h2>
            <form onSubmit={handleSubmit}>
              <input className="auth-input" name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
              <input className="auth-input" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
              <button className="auth-button" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Đang đăng nhập...
                  </>
                ) : 'Đăng nhập'}
              </button>
            </form>
            <div className="auth-message" style={{ color: message ? 'red' : 'inherit' }}>{message}</div>
            <a className="auth-link" href="/register">Chưa có tài khoản? Đăng ký</a>
          </div>
        </div>
      </div>
  );
}
