import React, { useEffect, useState, useRef } from 'react';
import '../../CSS/profile.css';
import { useLocation } from 'react-router-dom';
import { getOrdersByUser, cancelOrder } from '../../service/order.service';
import { changePassword, getUserById } from '../../service/account.service';
import { getProfileByAccountId, createProfile, updateProfile, uploadImage } from '../../service/profile.service';
// import { statusLabel } from '../../utils/status';
import { searchProducts } from '../../service/product.service';
import ConfirmModal from '../../components/ConfirmModal';
import Toast from '../../components/Toast';

export default function Profile() {
  const raw = sessionStorage.getItem('user');
  const user = raw ? JSON.parse(raw) : null;
  const accountId = user?.id || user?._id || user?.accountId || null;

  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const avatarInputRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [editProfile, setEditProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [productsMap, setProductsMap] = useState({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('warning');
  const [cancellingOrders, setCancellingOrders] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState('');
  const [avatarMessageType, setAvatarMessageType] = useState('warning');
  const [pwMessage, setPwMessage] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [toast, setToast] = useState({ message: '', type: '' });
  const [pwMessageType, setPwMessageType] = useState('warning');
  const [pw, setPw] = useState({ oldPassword: '', newPassword: '' });
  const [activeTab, setActiveTab] = useState('info');
  const location = useLocation();
  const ordersRef = useRef(null);
  const passwordRef = useRef(null);

  // backend now stores Vietnamese labels directly; show them as-is
  const statusLabel = (status) => String(status || '');

  // format shipping address which may be a string or a Stripe-style object
  const formatAddress = (addr) => {
    if (!addr) return '';
    if (typeof addr === 'string') return addr;
    if (typeof addr === 'object') {
      const a = addr;
      const parts = [];
      if (a.line1) parts.push(a.line1);
      if (a.line2) parts.push(a.line2);
      if (a.city) parts.push(a.city);
      if (a.state) parts.push(a.state);
      if (a.postal_code) parts.push(a.postal_code);
      if (a.country) parts.push(a.country);
      return parts.filter(Boolean).join(', ');
    }
    return String(addr);
  };


  const handleCancelOrder = async (orderId) => {
    if (!orderId) return;
    const token = sessionStorage.getItem('token');
    if (!token) { 
      setToast({ message: 'Vui lòng đăng nhập', type: 'warning' }); 
      return; 
    }
    // find current order and ensure it's pending
    const current = orders.find(o => String(o._id) === String(orderId));
    if (!current) { 
      setToast({ message: 'Đơn hàng không tồn tại', type: 'warning' }); 
      return; 
    }
    if (String(current.status) !== 'Chờ xử lý') { 
      setToast({ message: 'Chỉ có đơn đang chờ xử lý mới có thể hủy', type: 'warning' }); 
      return; 
    }
    
    // Hiển thị ConfirmModal thay vì window.confirm
    setOrderToCancel(orderId);
    setShowConfirmModal(true);
  };

  const confirmCancelOrder = async () => {
    if (!orderToCancel) return;
    const token = sessionStorage.getItem('token');
    
    try {
      setCancellingOrders(prev => [...prev, String(orderToCancel)]);
      setToast({ message: 'Đang hủy đơn...', type: 'info' });
      await cancelOrder(token, orderToCancel);
      setOrders(prev => prev.map(o => (String(o._id) === String(orderToCancel) ? { ...(o || {}), status: 'Đã hủy' } : o)));
      setToast({ message: 'Đã hủy đơn hàng thành công', type: 'success' });
    } catch (err) {
      console.error('cancelOrder', err);
      setToast({ message: err?.message || 'Lỗi khi hủy đơn', type: 'error' });
    } finally {
      setCancellingOrders(prev => prev.filter(id => String(id) !== String(orderToCancel)));
      setShowConfirmModal(false);
      setOrderToCancel(null);
    }
  };

  useEffect(() => {
    if (location.hash === '#orders') setActiveTab('orders');
    if (location.hash === '#password') setActiveTab('password');
  }, [location.hash]);

  useEffect(() => {
    if (!accountId) { setLoading(false); return; }
    const token = sessionStorage.getItem('token');
    if (!token) { setMessage('Vui lòng đăng nhập'); setLoading(false); return; }

    (async () => {
      try {
        const [accResp, ordersResp] = await Promise.all([
          getUserById(token, accountId).catch(() => null),
          getOrdersByUser(token, accountId).catch(() => [])
        ]);
        const acc = accResp && accResp.data ? accResp.data : accResp;
        if (acc) {
          let resolvedProfile = acc.profile || null;
          if (!resolvedProfile) {
            try {
              const rawLs = sessionStorage.getItem('user');
              const ls = rawLs ? JSON.parse(rawLs) : null;
              if (ls && ls.profile) resolvedProfile = ls.profile;
            } catch (err) {
              console.log('LocalStorage profile fetch failed', err);
            }
          }

          if (!resolvedProfile) {
            try {
              const profileRes = await getProfileByAccountId(token, accountId).catch(() => null);
              if (profileRes) resolvedProfile = profileRes;
            } catch (e) {
              console.warn('Profile fallback fetch failed', e);
            }
          }

          const finalProfile = resolvedProfile || (acc && acc.profile) || null;
          setProfile(finalProfile || null);
          setEditProfile(finalProfile ? { ...finalProfile } : null);
          // init avatar preview
          const initialAvatar = (finalProfile && (finalProfile.avatar || finalProfile.image)) || (acc && acc.avatar) || (acc && acc.profile && acc.profile.avatar) || (user && (user.avatar || user.profile && user.profile.avatar));
          setAvatarPreview(initialAvatar || '');
        }
        setOrders(ordersResp || []);
      } catch (err) {
        console.error('Profile load error', err);
        setMessage('Lỗi khi tải dữ liệu');
      } finally {
        setLoading(false);
      }
    })();
  }, [accountId]);

  // load products map for nicer order display
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await searchProducts();
        const list = Array.isArray(data) ? data : data?.data || [];
        const map = {};
        list.forEach(p => { if (p && p._id) map[p._id] = p; });
        if (!cancelled) setProductsMap(map);
      } catch (err) {
        console.error('loadProducts in Profile', err);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleChange = e => setPw({ ...pw, [e.target.name]: e.target.value });

  const handleAvatarSelect = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setAvatarFile(f);
    try {
      const url = URL.createObjectURL(f);
      setAvatarPreview(url);
    } catch (err) {
      setAvatarPreview('');
    }
  };

  const handleUploadAvatar = async () => {
    // use avatar-specific message state to avoid showing the same message in other sections
    setAvatarMessage('');
    setAvatarMessageType('warning');
    if (!avatarFile) { setAvatarMessage('Vui lòng chọn ảnh'); return; }
    const token = sessionStorage.getItem('token');
    if (!token) { setMessage('Vui lòng đăng nhập'); return; }
    try {
      setUploading(true);
      const form = new FormData();
      form.append('file', avatarFile);
      const data = await uploadImage(token, avatarFile);
      const avatarUrl = data && (data.url || data.secure_url || data.data?.url) || '';
      if (!avatarUrl) throw new Error('Không nhận được url ảnh từ server');

      // save to profile on backend
      const payload = { ...(editProfile || {}), avatar: avatarUrl };
      if (payload._id || payload.id) {
        const id = payload._id || payload.id;
        const updated = await updateProfile(token, id, payload);
        setProfile(updated);
        setEditProfile({ ...updated });
        setAvatarPreview(avatarUrl);
        try { const raw = sessionStorage.getItem('user'); if (raw) { const u = JSON.parse(raw); u.profile = updated; sessionStorage.setItem('user', JSON.stringify(u)); } } catch (e) { }
        setAvatarMessage('Ảnh đại diện đã được cập nhật');
        setAvatarMessageType('success');
        // auto-dismiss
        setTimeout(() => setAvatarMessage(''), 4000);
      } else {
        // create profile with avatar
        const body = { ...(editProfile || {}), accountId, avatar: avatarUrl };
        const created = await createProfile(token, body);
        setProfile(created);
        setEditProfile({ ...created });
        setAvatarPreview(avatarUrl);
        try { const raw = sessionStorage.getItem('user'); if (raw) { const u = JSON.parse(raw); u.profile = created; sessionStorage.setItem('user', JSON.stringify(u)); } } catch (e) { }
        setAvatarMessage('Ảnh đại diện đã được cập nhật');
        setAvatarMessageType('success');
        // auto-dismiss
        setTimeout(() => setAvatarMessage(''), 4000);
      }
      // cleanup selected file and preview URL
      try {
        if (avatarPreview && avatarPreview.startsWith('blob:')) {
          URL.revokeObjectURL(avatarPreview);
        }
      } catch (e) { }
      setAvatarFile(null);
      if (avatarInputRef && avatarInputRef.current) avatarInputRef.current.value = '';
    } catch (err) {
      console.error('uploadAvatar', err);
      setAvatarMessage(err?.message || 'Lỗi khi upload ảnh');
      setAvatarMessageType('warning');
      setTimeout(() => setAvatarMessage(''), 6000);
    } finally {
      setUploading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMessage('');
    setPwMessageType('warning');
    if (!pw.oldPassword || !pw.newPassword) { setPwMessage('Vui lòng nhập đầy đủ thông tin'); setPwMessageType('warning'); return; }
    try {
      const token = sessionStorage.getItem('token');
      if (!token || !accountId) { setPwMessage('Vui lòng đăng nhập lại'); setPwMessageType('warning'); return; }
      await changePassword(token, accountId, pw.oldPassword, pw.newPassword);
      setPwMessage('Đổi mật khẩu thành công');
      setPwMessageType('success');
      setTimeout(() => setPwMessage(''), 4000);
      setPw({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      console.error('changePassword', err);
      setPwMessage(err?.message || 'Lỗi khi đổi mật khẩu');
      setPwMessageType('warning');
      setTimeout(() => setPwMessage(''), 6000);
    }
  };

  if (!user) return <div className="container mt-4">Vui lòng đăng nhập để xem hồ sơ.</div>;

  return (
    <div className="container mt-4 profile-container">
      <div className="profile-tabs">
        <button className={activeTab === 'info' ? 'active' : ''} onClick={() => setActiveTab('info')}>Thông tin</button>
        <button className={activeTab === 'password' ? 'active' : ''} onClick={() => setActiveTab('password')}>Đổi mật khẩu</button>
        <button className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>Đơn hàng</button>
      </div>

      <div className="row">
        <div className="col-md-4 mb-4">
          <div className="profile-card card">
            <div className="card-body">
              <h4 className="card-title">Hồ sơ cá nhân</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 96, height: 96, borderRadius: '50%', overflow: 'hidden', background: '#f4f4f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {avatarPreview ? <img src={avatarPreview} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ color: '#999' }}>No avatar</div>}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0 }}><strong>Username:</strong> {user.username}</p>
                  <div style={{ marginTop: 8 }}>
                    {/* hidden file input, triggered by the button below */}
                    <input ref={avatarInputRef} id="avatarInput" type="file" accept="image/*" onChange={handleAvatarSelect} style={{ display: 'none' }} />
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <button className="btn btn-sm btn-primary" onClick={() => avatarInputRef.current && avatarInputRef.current.click()}>Chọn ảnh</button>
                      {avatarFile && <div style={{ fontSize: 13 }}>{avatarFile.name}</div>}
                      {avatarFile && (
                        <button className="btn btn-sm btn-primary" onClick={handleUploadAvatar} disabled={uploading}>
                          {uploading ? 'Đang tải...' : 'Upload avatar'}
                        </button>
                      )}
                    </div>
                    {avatarMessage && (
                      <div className={`alert alert-${avatarMessageType === 'success' ? 'success' : 'warning'} mt-2`} role="alert" style={{ marginTop: 8 }}>
                        {avatarMessage}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-8">
          {activeTab === 'info' && (
            <div className="profile-card card">
              <div className="card-body">
                <h4 className="card-title">Thông tin chi tiết</h4>
                {loading ? <div>Đang tải...</div> : (
                  <div>
                    {!editing ? (
                      <>
                        <p><strong>Tên:</strong> {(profile && profile.name) || ''}</p>
                        <p><strong>Email:</strong> {(profile && profile.email) || user.email || ''}</p>
                        <p><strong>SĐT:</strong> {(profile && profile.phone) || ''}</p>
                        <p><strong>Địa chỉ:</strong> {(profile && profile.address) || ''}</p>
                        <div style={{ marginTop: 12 }}>
                          <button className="btn btn-primary" onClick={() => { setEditing(true); setEditProfile(profile ? { ...profile } : { name: '', email: user.email || '', phone: '', address: '' }); }}>Chỉnh sửa</button>
                        </div>
                      </>
                    ) : (
                      <div>
                        <div className="mb-2">
                          <label className="form-label">Tên</label>
                          <input className="form-control" name="name" value={(editProfile && editProfile.name) || ''} onChange={(e) => setEditProfile(prev => ({ ...(prev || {}), name: e.target.value }))} />
                        </div>
                        <div className="mb-2">
                          <label className="form-label">Email</label>
                          <input className="form-control" name="email" value={(editProfile && editProfile.email) || ''} onChange={(e) => setEditProfile(prev => ({ ...(prev || {}), email: e.target.value }))} />
                        </div>
                        <div className="mb-2">
                          <label className="form-label">SĐT</label>
                          <input className="form-control" name="phone" value={(editProfile && editProfile.phone) || ''} onChange={(e) => setEditProfile(prev => ({ ...(prev || {}), phone: e.target.value }))} />
                        </div>
                        <div className="mb-2">
                          <label className="form-label">Địa chỉ</label>
                          <input className="form-control" name="address" value={(editProfile && editProfile.address) || ''} onChange={(e) => setEditProfile(prev => ({ ...(prev || {}), address: e.target.value }))} />
                        </div>
                        <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                          <button className="btn btn-success" onClick={async () => {
                            // save
                            if (saving) return;
                            setSaving(true);
                            setMessage('');
                            const token = sessionStorage.getItem('token');
                            if (!token) { setMessage('Vui lòng đăng nhập'); setSaving(false); return; }
                            try {
                              if (editProfile && (editProfile._id || editProfile.id)) {
                                const id = editProfile._id || editProfile.id;
                                const data = await updateProfile(token, id, editProfile);
                                setProfile(data);
                                try { const raw = sessionStorage.getItem('user'); if (raw) { const u = JSON.parse(raw); u.profile = data; sessionStorage.setItem('user', JSON.stringify(u)); } } catch (e) { }
                                setMessage('Lưu hồ sơ thành công');
                              } else {
                                // create
                                const body = { ...(editProfile || {}), accountId };
                                const data = await createProfile(token, body);
                                setProfile(data);
                                try { const raw = sessionStorage.getItem('user'); if (raw) { const u = JSON.parse(raw); u.profile = data; sessionStorage.setItem('user', JSON.stringify(u)); } } catch (e) { }
                                setMessage('Tạo hồ sơ thành công');
                              }
                              setEditing(false);
                            } catch (err) {
                              console.error('saveProfile', err);
                              setMessage(err?.message || 'Lỗi khi lưu hồ sơ');
                            } finally {
                              setSaving(false);
                            }
                          }}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
                          <button className="btn btn-secondary" onClick={() => { setEditing(false); setEditProfile(profile ? { ...profile } : null); setMessage(''); }}>Hủy</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'password' && (
            <div className="profile-card card">
              <div className="card-body">
                <h4 className="card-title">Đổi mật khẩu</h4>
                <form onSubmit={handleChangePassword}>
                  <div className="mb-2">
                    <label className="form-label">Mật khẩu hiện tại</label>
                    <input
                      name="oldPassword"
                      type="password"
                      placeholder="Mật khẩu hiện tại"
                      value={pw.oldPassword || ''}
                      onChange={handleChange}
                      className="form-control"
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Mật khẩu mới</label>
                    <input
                      name="newPassword"
                      type="password"
                      placeholder="Mật khẩu mới"
                      value={pw.newPassword || ''}
                      onChange={handleChange}
                      className="form-control"
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Xác nhận mật khẩu mới</label>
                    <input
                      name="confirmPassword"
                      type="password"
                      placeholder="Xác nhận mật khẩu mới"
                      value={pw.confirmPassword || ''}
                      onChange={handleChange}
                      className="form-control"
                      required
                    />
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <button className="btn btn-primary" type="submit">Đổi mật khẩu</button>
                  </div>
                </form>
                {pwMessage && (
                  <div className={`alert alert-${pwMessageType === 'success' ? 'success' : 'warning'} mt-2`} style={{ marginTop: 8 }}>
                    {pwMessage}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="profile-card card">
              <div className="card-body">
                <h4 className="card-title" ref={ordersRef}>Lịch sử mua hàng</h4>
                {loading ? <div>Đang tải...</div> : (
                  <>
                    {orders.length === 0 ? (
                      <div>Chưa có đơn hàng nào</div>
                    ) : (
            <div className="review-list-scroll" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        {orders.map((o, idx) => (
                          <div className="card mb-2" key={o._id || idx}>
                            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <strong style={{ fontSize: 16 }}>Đơn {o._id}</strong>
                                <div className="text-muted" style={{ fontSize: 13 }}>Ngày: {o.createdAt ? new Date(o.createdAt).toLocaleString() : ''}</div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ marginBottom: 6 }}>Trạng thái: <strong>{statusLabel(o.status)}</strong></div>
                                {String(o.status) === 'Chờ xử lý' && (
                                  <div style={{ marginTop: 6 }}>
                                    <button
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => handleCancelOrder(o._id)}
                                      disabled={cancellingOrders.includes(String(o._id))}
                                    >
                                      {cancellingOrders.includes(String(o._id)) ? 'Đang hủy...' : 'Hủy đơn'}
                                    </button>
                                  </div>
                                )}
                                {o.paymentMethod && (
                                  <div style={{ marginBottom: 6 }}>Thanh toán: <strong>{
                                    o.paymentMethod === 'cod' ? 'Tiền mặt (COD)' :
                                      o.paymentMethod === 'card' ? 'Thẻ / Thanh toán online' :
                                        o.paymentMethod === 'momo' ? 'Ví Momo' :
                                          o.paymentMethod === 'bank_transfer' ? 'Chuyển khoản ngân hàng' : o.paymentMethod
                                  }</strong></div>
                                )}
                                <div style={{ fontWeight: 600 }}>Tổng: {(o.total || 0).toLocaleString('vi-VN')}₫</div>
                              </div>
                            </div>
                            <div className="card-body">
                              <h6>Sản phẩm</h6>
                              {o.items && o.items.length > 0 ? (
                                <div className="mb-2">
                                  {o.items.map((it, i) => {
                                    const pid = it.productId && (typeof it.productId === 'string' ? it.productId : (it.productId._id || ''));
                                    const productFromMap = pid ? productsMap[pid] : null;
                                    const image = it.image || it.productImage || (productFromMap && (productFromMap.image || productFromMap.productImage)) || '';
                                    const displayName = it.name || (productFromMap && (productFromMap.name || productFromMap.title)) || pid || 'Sản phẩm';
                                    return (
                                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid #f0f0f0', borderRadius: 6, marginBottom: 8 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                          <div style={{ width: 72, height: 56, background: '#f7f7f7', borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {image ? <img src={image} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ color: '#999' }}>No image</div>}
                                          </div>
                                          <div>
                                            <div style={{ fontWeight: 600 }}>{displayName}</div>
                                            <div className="text-muted" style={{ fontSize: 13 }}>Số lượng: {it.quantity} × {(it.price || 0).toLocaleString('vi-VN')}₫</div>
                                          </div>
                                        </div>
                                        <div style={{ fontWeight: 600 }}>{((it.price || 0) * (it.quantity || 1)).toLocaleString('vi-VN')}₫</div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : <div>Không có mục nào trong đơn.</div>}

                              <h6>Thông tin giao hàng</h6>
                              {(o.shipping || o.email || user) ? (
                                <div className="mb-2">
                                  <div><strong>Tên người nhận:</strong> {(o.shipping && (o.shipping.fullName || o.shipping.name)) || o.name || o.email || user?.username || ''}</div>
                                  <div><strong>Email:</strong> {(o.shipping && o.shipping.email) || o.email || user?.email || ''}</div>
                                  <div><strong>SĐT:</strong> {(o.shipping && o.shipping.phone) || o.phone || ''}</div>
                                  <div><strong>Địa chỉ:</strong> {formatAddress((o.shipping && o.shipping.address) || o.address) || ''}</div>
                                </div>
                              ) : <div>Không có thông tin giao hàng</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ConfirmModal for Cancel Order */}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setOrderToCancel(null);
        }}
        onConfirm={confirmCancelOrder}
        title="Xác nhận hủy đơn hàng"
        message="Bạn có chắc chắn muốn hủy đơn hàng này không?"
      />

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
