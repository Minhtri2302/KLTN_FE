import React from 'react';

const BannerCarousel = () => {
  return (
    <div id="bannerCarousel" className="carousel slide" data-bs-ride="carousel">
      <div className="carousel-inner">
        <div className="carousel-item active">
          <img src="images/banner1.jpg" className="d-block w-100" alt="Banner 1" />
        </div>
        <div className="carousel-item">
          <img src="images/banner2.jpg" className="d-block w-100" alt="Banner 2" />
        </div>
        <div className="carousel-item">
          <img src="images/banner3.jpg" className="d-block w-100" alt="Banner 3" />
        </div>
        <div className="carousel-item">
          <img src="images/banner4.jpg" className="d-block w-100" alt="Banner 4" />
        </div>
      </div>

      {/* Carousel Controls */}
      <button className="carousel-control-prev" type="button" data-bs-target="#bannerCarousel" data-bs-slide="prev">
        <span className="carousel-control-prev-icon" aria-hidden="true"></span>
        <span className="visually-hidden">Previous</span>
      </button>
      <button className="carousel-control-next" type="button" data-bs-target="#bannerCarousel" data-bs-slide="next">
        <span className="carousel-control-next-icon" aria-hidden="true"></span>
        <span className="visually-hidden">Next</span>
      </button>
    </div>
  );
};

export default BannerCarousel;