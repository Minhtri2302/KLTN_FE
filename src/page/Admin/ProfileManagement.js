import React, { useState, useEffect } from 'react';
import { listProfiles, createProfile, updateProfile, deleteProfile, uploadImage as uploadProfileImage } from '../../service/profile.service';
import { listAccounts } from '../../service/account.service';
import ConfirmModal from '../../components/ConfirmModal';
import Toast from '../../components/Toast';
import '../../CSS/loading.css';

const LoadingSpinner = () => (
  <div className="loading-overlay">
    <div className="loading-spinner"></div>
    <p className="loading-text">Đang tải dữ liệu<span className="loading-dots"></span></p>
  </div>
);

export default function ProfileManagement({ token }) {
  const effectiveToken = token || sessionStorage.getItem('token');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userProfiles, setUserProfiles] = useState([]);
  const [showUserProfileModal, setShowUserProfileModal] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [accountsList, setAccountsList] = useState([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [toast, setToast] = useState({ message: '', type: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
  const [profiles, accounts] = await Promise.all([listProfiles(effectiveToken), listAccounts(effectiveToken)]);
      setUserProfiles(profiles || []);
      setAccountsList(accounts || []);
    } catch (err) {
      console.error('Error loading profiles/accounts', err);
      setUserProfiles([]);
      setAccountsList([]);
    } finally { setLoading(false); }
  };

  const openUserProfileForm = (profile = null, accountId = '') => {
    if (profile) setCurrentUserProfile(profile);
    else setCurrentUserProfile({ accountId: accountId || accountsList[0]?._id || '', name: '', email: '', phone: '', address: '' });
    setShowUserProfileModal(true);
  };

  const handleSaveUserProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    const form = e.target; const formData = new FormData(form);
    const name = (formData.get('name') || '').toString().trim();
    const email = (formData.get('email') || '').toString().trim();
    const phone = (formData.get('phone') || '').toString().trim();
    const address = (formData.get('address') || '').toString().trim();
    const accountId = (formData.get('accountId') || '').toString().trim();
    if (!name) { setToast({ message: 'Tên bắt buộc', type: 'warning' }); setLoading(false); return; }
    if (!accountId) { setToast({ message: 'Account ID bắt buộc', type: 'warning' }); setLoading(false); return; }

    try {
      let avatarUrl = currentUserProfile?.avatar || '';
      const fileInput = form.querySelector('input[name="avatar"]');
      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0];
  const uploadData = await uploadProfileImage(effectiveToken, file);
        avatarUrl = uploadData?.url || uploadData?.secure_url || avatarUrl;
      }

      const body = { name, email, phone, address, accountId };
      if (avatarUrl) body.avatar = avatarUrl;

      if (currentUserProfile && (currentUserProfile._id || currentUserProfile.id)) {
        const id = currentUserProfile._id || currentUserProfile.id;
        await updateProfile(effectiveToken, id, body);
        setToast({ message: 'Cập nhật hồ sơ thành công', type: 'success' });
      } else {
        await createProfile(effectiveToken, body);
        setToast({ message: 'Tạo hồ sơ thành công', type: 'success' });
      }
      setShowUserProfileModal(false); setCurrentUserProfile(null); await loadData();
    } catch (err) { console.error('Error saving user profile', err); setToast({ message: 'Lỗi khi lưu hồ sơ', type: 'error' }); }
    finally { setLoading(false); }
  };

  const handleDeleteUserProfile = async (id) => {
    setItemToDelete(id);
    setShowConfirmModal(true);
  };

  const confirmDelete = async () => {
    setShowConfirmModal(false);
    setLoading(true);
    try { 
      await deleteProfile(effectiveToken, itemToDelete); 
      await loadData(); 
      setToast({ message: 'Xóa hồ sơ thành công', type: 'success' });
    }
    catch (err) { console.error('Error deleting profile', err); setToast({ message: 'Có lỗi khi xóa hồ sơ', type: 'error' }); }
    finally { 
      setLoading(false);
      setItemToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowConfirmModal(false);
    setItemToDelete(null);
  };

  const q = searchQuery.toLowerCase();
  const filteredProfiles = userProfiles.filter(p => !searchQuery || (p.name || '').toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q) || (p.phone || '').toLowerCase().includes(q));

  return (
    <>
      <div style={{ position: 'relative' }}>
        {loading && <LoadingSpinner />}
        <div className="section-header">
          <h3>Quản lý Hồ sơ</h3>
          <div>
            <input className="form-control form-control-sm" placeholder="Tìm hồ sơ..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            <button type="button" className="btn-add-purple" onClick={() => openUserProfileForm(null)} aria-label="Thêm Profile">
              <span className="add-icon">+</span>
              <span>Thêm Profile</span>
            </button>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="table table-hover" style={{ tableLayout: 'auto', width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ verticalAlign: 'middle', textAlign: 'center' }}>Avatar</th>
                <th style={{ verticalAlign: 'middle', textAlign: 'center' }}>Tên</th>
                <th style={{ verticalAlign: 'middle', textAlign: 'center' }}>Email</th>
                <th style={{ verticalAlign: 'middle', textAlign: 'center' }}>Phone</th>
                <th style={{ verticalAlign: 'middle', textAlign: 'center' }}>Account ID</th>
                <th style={{ verticalAlign: 'middle', textAlign: 'center' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredProfiles.map(p => (
                <tr key={p._id}>
                  <td style={{ verticalAlign: 'middle', textAlign: 'center' }}><img src={p.avatar} alt={p.name} className="product-image-preview" style={{ maxWidth: 60, maxHeight: 60 }} /></td>
                  <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{p.name}</td>
                  <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{p.email}</td>
                  <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>{p.phone}</td>
                  <td style={{ verticalAlign: 'middle', textAlign: 'center' }}><code>{p.accountId}</code></td>
                  <td style={{ verticalAlign: 'middle', textAlign: 'center' }} >
                    <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <button className="btn btn-sm btn-warning me-1" onClick={() => openUserProfileForm(p)}>Sửa</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDeleteUserProfile(p._id)}>Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* Modal */}
      {showUserProfileModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <form onSubmit={handleSaveUserProfile}>
                <div className="modal-header">
                  <h5 className="modal-title">{currentUserProfile?._id ? 'Sửa hồ sơ' : 'Tạo hồ sơ'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowUserProfileModal(false)}></button>
                </div>
                <div className="modal-body">
                  <div className="form-group mb-2">
                    <label>Account ID (Liên kết với tài khoản)</label>
                    <select name="accountId" className="form-select" defaultValue={currentUserProfile?.accountId} required>
                      <option value="" disabled>-- Chọn tài khoản --</option>
                      {accountsList.map(acc => (
                        <option key={acc._id} value={acc._id}>{acc.username} (ID: {acc._id})</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group mb-2">
                    <label>Tên</label>
                    <input name="name" className="form-control" defaultValue={currentUserProfile?.name} required />
                  </div>
                  <div className="row">
                    <div className="col-md-6 form-group mb-2">
                      <label>Email</label>
                      <input name="email" type="email" className="form-control" defaultValue={currentUserProfile?.email} />
                    </div>
                    <div className="col-md-6 form-group mb-2">
                      <label>Phone</label>
                      <input name="phone" className="form-control" defaultValue={currentUserProfile?.phone} />
                    </div>
                  </div>
                  <div className="form-group mb-2">
                    <label>Địa chỉ</label>
                    <input name="address" className="form-control" defaultValue={currentUserProfile?.address} />
                  </div>
                  <div className="form-group mb-2">
                    <label>Avatar</label>
                    <input name="avatar" type="file" className="form-control" accept="image/*" />
                    {currentUserProfile?.avatar && <img src={currentUserProfile.avatar} alt="Avatar" style={{maxWidth: 100, maxHeight: 100, marginTop: 10}} />}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowUserProfileModal(false)}>Hủy</button>
                  <button type="submit" className="btn btn-primary">Lưu</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa hồ sơ này không? Hành động này không thể hoàn tác."
      />

      {toast.message && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: '' })}
        />
      )}
    </>
  );
}