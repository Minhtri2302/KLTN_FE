import { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import "../../CSS/contact.css";
import { createContact } from '../../service/contact.service';

export default function ContactPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState(null);

  useEffect(() => {
    try {
  const raw = sessionStorage.getItem('user');
      if (raw) {
        const user = JSON.parse(raw);
        // support various shapes: top-level user.username/email or nested user.profile
        const profile = user.profile || {};
        const name = profile.name || user.name || user.username || '';
        const email = profile.email || user.email || '';
        setForm(f => ({ ...f, name: name || f.name || '', email: email || f.email || '' }));
      }
    } catch (err) {
  console.error('Failed to parse user from sessionStorage', err);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let user = null;
  try { user = JSON.parse(sessionStorage.getItem('user')); } catch (err) { user = null; }
    if (!user) {
      navigate('/login', { state: { from: '/contact' } });
      return;
    }

    if (!form.name || !form.email || !form.message) {
      setStatus({ type: 'error', text: 'Vui lòng điền đầy đủ thông tin.' });
      return;
    }
    (async () => {
      try {
        setStatus({ type: 'loading', text: 'Đang gửi...' });
        // attach user id to the contact payload
        let payload = { ...form };
        if (user && (user._id || user.id)) payload.userId = user._id || user.id;
        await createContact(payload);
        setStatus({ type: 'success', text: 'Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.' });
        // If user is logged in, keep their name/email and only clear the message.
        if (user) {
          setForm(f => ({ ...f, message: "" }));
        } else {
          // guest - clear all fields
          setForm({ name: "", email: "", message: "" });
        }
        // auto-dismiss success message after a short delay
        setTimeout(() => setStatus(null), 4000);
      } catch (err) {
        console.error('submit contact', err);
        setStatus({ type: 'error', text: (err.message && err.message !== 'Error' ? err.message : 'Không thể gửi liên hệ. Vui lòng thử lại sau.') });
      }
    })();
  };

  return (
    <div className="contact-page container my-5">
      <h2>Liên hệ</h2>
      <p>Nếu bạn có câu hỏi hoặc cần hỗ trợ, hãy gửi thông tin cho chúng tôi.</p>

      <div className="row">
        <div className="col-md-6">
          <form className="contact-form" onSubmit={handleSubmit}>
            {status && (
              <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-danger'}`}>{status.text}</div>
            )}
            <div className="mb-3">
              <label className="form-label">Họ và tên</label>
              <input name="name" value={form.name} onChange={handleChange} className="form-control" placeholder="Họ và tên" />
            </div>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input name="email" value={form.email} onChange={handleChange} className="form-control" placeholder="Email" />
            </div>
            <div className="mb-3">
              <label className="form-label">Lời nhắn</label>
              <textarea name="message" value={form.message} onChange={handleChange} className="form-control" rows={6} />
            </div>
            <button className="btn btn-primary">Gửi liên hệ</button>
          </form>
        </div>

        <div className="col-md-6">
          <div className="contact-info p-3">
            <h5>Thông tin shop</h5>
            <p><strong>Địa chỉ:</strong> 123 Đường ABC, Quận XYZ</p>
            <p><strong>Email:</strong> support@bikeshop.example</p>
            <p><strong>Hotline:</strong> 0123 456 789</p>
          </div>
        </div>
      </div>
    </div>
  );
}
