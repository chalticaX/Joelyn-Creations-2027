import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingCart } from "lucide-react";
import api, {getImageUrl} from "../services/api";
import "./ProductDetails.css";

function ProductDetails() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFavourite, setIsFavourite] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [cartError, setCartError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setProduct(null);

        const response = await api.get(
          `/products/${productId}`,
          { signal: controller.signal }
        );

        const data = response.data;

        const fetchedProduct =
          data.product ||
          data.data?.product ||
          data.data ||
          data;

        if (!fetchedProduct?.id) {
          throw new Error("Product not found.");
        }

        const image = getImageUrl(
  fetchedProduct.images?.[0]?.imageUrl || ""
);

        setProduct({
          ...fetchedProduct,
          image,
          price: Number(fetchedProduct.price),
        });
      } catch (error) {
        if (error.name === "CanceledError") return;

        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to retrieve this artwork."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => controller.abort();
  }, [productId]);

  useEffect(() => {
    if (!product) return;

    try {
      const saved = JSON.parse(
        localStorage.getItem("joelyn_wishlist") || "[]"
      );

      setIsFavourite(
        Array.isArray(saved) &&
          saved.some((item) => item.id === product.id)
      );
    } catch {
      setIsFavourite(false);
    }
  }, [product]);

  const formatCurrency = (price, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(Number(price));
  };

  const handleAddToCart = () => {
    if (!product) return;

    setCartError("");

    if (
      product.type === "PHYSICAL" &&
      Number(product.stockQuantity ?? 0) <= 0
    ) {
      setCartError("This artwork is currently out of stock.");
      return;
    }

    let existingCart = [];

    try {
      const savedCart = JSON.parse(
        localStorage.getItem("joelyn_cart") || "[]"
      );

      existingCart = Array.isArray(savedCart) ? savedCart : [];
    } catch {
      existingCart = [];
    }

    const existingProduct = existingCart.find(
      (item) => item.id === product.id && item.size === null
    );

    if (
      existingProduct &&
      product.type === "PHYSICAL" &&
      Number(existingProduct.quantity) >= Number(product.stockQuantity)
    ) {
      setCartError("You cannot add more than the available stock.");
      return;
    }

    let updatedCart;

    if (existingProduct) {
      updatedCart = existingCart.map((item) =>
        item.cartItemId === existingProduct.cartItemId
          ? {
              ...item,
              quantity: Number(item.quantity) + 1,
            }
          : item
      );
    } else {
      updatedCart = [
        ...existingCart,
        {
          ...product,
          cartItemId: `${product.id}-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`,
          price: Number(product.price),
          quantity: 1,
          size: null,
        },
      ];
    }

    localStorage.setItem(
      "joelyn_cart",
      JSON.stringify(updatedCart)
    );

    setAddedToCart(true);

    setTimeout(() => {
      setAddedToCart(false);
    }, 2500);
  };

  const toggleWishlist = () => {
    if (!product) return;

    let currentWishlist = [];

    try {
      const saved = JSON.parse(
        localStorage.getItem("joelyn_wishlist") || "[]"
      );

      currentWishlist = Array.isArray(saved) ? saved : [];
    } catch {
      currentWishlist = [];
    }

    const alreadySaved = currentWishlist.some(
      (item) => item.id === product.id
    );

    const updatedWishlist = alreadySaved
      ? currentWishlist.filter((item) => item.id !== product.id)
      : [
          ...currentWishlist,
          {
            ...product,
            price: Number(product.price),
          },
        ];

    localStorage.setItem(
      "joelyn_wishlist",
      JSON.stringify(updatedWishlist)
    );

    setIsFavourite(!alreadySaved);
  };

  if (loading) {
    return (
      <main className="product-not-found">
        <h2>Loading artwork...</h2>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="product-not-found">
        <h2>Artwork not found</h2>
        <p>{error || "This artwork is unavailable."}</p>
        <Link to="/market">Return to Market</Link>
      </main>
    );
  }

  const isOutOfStock =
    product.type === "PHYSICAL" &&
    Number(product.stockQuantity ?? 0) <= 0;

  const categoryLabel = {
    PAINTING: "Paintings",
    ART_PRINT: "Art Prints",
    DIGITAL_ART: "Digital Art",
  };

  return (
    <main
      className="product-details-page"
      style={{
        backgroundImage: "url('/hero.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <section className="product-details-container">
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

        <div className="product-details-image">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
            />
          ) : (
            <div className="product-image-unavailable">
              Artwork image unavailable
            </div>
          )}
        </div>

        <div className="product-details-content">
          <div className="product-information">
            <h1>{product.name}</h1>

            <p className="product-category">
              {categoryLabel[product.category] || product.category}
            </p>

            <h2 className="product-price">
              {formatCurrency(product.price, product.currency)}
            </h2>

            <p className="product-description">
              {product.description}
            </p>

            {product.type === "PHYSICAL" && (
              <p className="product-stock">
                {isOutOfStock
                  ? "Out of Stock"
                  : `${product.stockQuantity} available`}
              </p>
            )}

            <div className="product-actions">
              <button
                className={`product-favourite ${
                  isFavourite ? "active" : ""
                }`}
                onClick={toggleWishlist}
                aria-label="Toggle favourite"
                type="button"
              >
                <Heart
                  size={30}
                  fill={isFavourite ? "currentColor" : "none"}
                />
              </button>

              <button
                className="add-to-cart-button"
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                {isOutOfStock ? (
                  "Out of Stock"
                ) : addedToCart ? (
                  "Added to Cart ✓"
                ) : (
                  <>
                    <ShoppingCart size={17} />
                    Add to Cart
                  </>
                )}
              </button>
            </div>

            {cartError && (
              <div className="cart-confirmation">
                {cartError}
              </div>
            )}

            {addedToCart && (
              <div className="cart-confirmation">
                Artwork successfully added to your cart.

                <button
                  type="button"
                  onClick={() => navigate("/checkout")}
                >
                  View Cart
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default ProductDetails;