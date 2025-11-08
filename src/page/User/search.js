import { useEffect, useState } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { searchProducts } from "../../service/product.service";
import "../../CSS/home.css";
// import ProductReviewSummary from "../../components/ProductReviewSummary";
function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function SearchResults() {
  const query = useQuery();
  const search = query.get("search") || "";
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const runSearch = async () => {
      setLoading(true);
      try {
        const results = await searchProducts(search);
        setProducts(results || []);
      } catch (err) {
        console.error("Search error:", err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    runSearch();
  }, [search]);

  const navigate = useNavigate();

  const goToProduct = (product) => {
    navigate(`/product/${product._id}`);
  };

  return (
    <div className="container my-5">
      <h2 className="mb-4 text-center">Kết quả tìm kiếm cho "{search}"</h2>
      {loading ? (
        <p className="text-center">Đang tìm kiếm...</p>
      ) : products.length === 0 ? (
        <div className="alert alert-info text-center">Không tìm thấy sản phẩm nào.</div>
      ) : (
        <>
          <div className="row">
            {products.map((prod) => (
              <div key={prod._id} className="col-12 col-md-4 col-lg-3 mb-4">
                <div className="product-item">
                  <Link to={`/product/${prod._id}`}>
                    {prod.image && <img src={prod.image} alt={prod.name} className="img-fluid product-thumbnail" />}
                    <h3 className="product-title">{prod.name}</h3>
                  </Link>
                  <strong className="product-price">{Number(prod.price).toLocaleString('vi-VN')}₫</strong>
                  <div className="d-flex gap-2">
                    <Link to={`/product/${prod._id}`} className="btn add-to-cart-btn">Thêm vào giỏ</Link>
                    <Link to={`/product/${prod._id}`} className="btn buy-now-btn">Mua ngay</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="text-center mt-4">
        <Link to="/" className="btn btn-outline-primary">← Quay lại trang chủ</Link>
      </div>
    </div>
  );
}
