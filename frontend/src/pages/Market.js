import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, {getImageUrl} from "../services/api";
import "./Market.css";

function Market() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/products");

        setProducts(response.data.products || []);
      } catch (error) {
        setError(
          error.response?.data?.message ||
            "Unable to load products. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const formatCurrency = (price, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(Number(price));
  };

  return (
    <main
      className="market-page"
      style={{
        backgroundImage: "url('/hero.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <section className="market-container">
        <h2 className="market-heading">
          More like this

          <div className="flex w-full justify-end mb-8 gap-8">
            <button
              type="button"
              className="page-back-button"
              onClick={() => window.history.back()}
            >
              ← Back
            </button>

            <Link to="/" className="page-home-button">
              ⌂ Home
            </Link>
          </div>
        </h2>

        {loading ? (
          <div className="market-message">
            Loading artwork...
          </div>
        ) : error ? (
          <div className="market-message">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="market-message">
            No artwork is currently available.
          </div>
        ) : (
          <div className="market-products">
            {products.map((product) => (
              <Link
                to={`/product/${product.slug}`}
                className="market-product"
                key={product.id}
              >
                <div className="market-product-image">
                  {product.images?.[0]?.imageUrl ? (
                    <img
                      src={getImageUrl(product.images[0].imageUrl)}
                      alt={
                        product.images[0].altText || product.name
                      }
                    />
                  ) : (
                    <div className="market-image-placeholder">
                      Artwork image unavailable
                    </div>
                  )}
                </div>

                <p className="market-product-price">
                  {formatCurrency(product.price, product.currency)}
                </p>

                <p className="market-product-name">
                  {product.name}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Market;