


import Auth from "./Auth";
import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [loading, setLoading] = useState(true);

  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  // Login state
  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = sessionStorage.getItem("shopease_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Order history
  const [orders, setOrders] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("shopease_orders") || "[]"
      );
    } catch {
      return [];
    }
  });

  // Fetch products
  const fetchProducts = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/products"
      );

      if (!response.ok) {
        throw new Error("Unable to fetch products");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "shopease_orders",
      JSON.stringify(orders)
    );
  }, [orders]);

  // Add product to cart
  const addToCart = (product) => {
    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item._id === product._id
      );

      if (existing) {
        if (existing.quantity >= product.stock) {
          alert("Maximum available stock reached!");
          return currentCart;
        }

        return currentCart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      if (product.stock <= 0) {
        alert("Product is out of stock!");
        return currentCart;
      }

      return [...currentCart, { ...product, quantity: 1 }];
    });
  };

  // Place order
  const placeOrder = async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    setPlacingOrder(true);
    setOrderMessage("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            customerName,
            customerEmail,
            items: cart.map((item) => ({
              productId: item._id,
              quantity: item.quantity
            }))
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to place order"
        );
      }

      setOrderMessage(
        "Order placed successfully! Order ID: " +
        data.order._id
      );

      setOrders((currentOrders) => [
        {
          _id: data.order._id,
          items: data.order.items,
          totalAmount: data.order.totalAmount,
          status: data.order.status,
          createdAt: data.order.createdAt
        },
        ...currentOrders
      ]);

      setCart([]);
      setShowCheckout(false);
      setCustomerName("");
      setCustomerEmail("");

      await fetchProducts();

    } catch (error) {
      setOrderMessage(error.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  // Change quantity
  const changeQuantity = (id, amount) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (item._id === id) {
            const newQuantity = item.quantity + amount;

            if (newQuantity > item.stock) {
              return item;
            }

            return { ...item, quantity: newQuantity };
          }

          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  // Remove product
  const removeFromCart = (id) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item._id !== id)
    );
  };

  // Cart calculations
  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Login check - correct location
  if (!loggedInUser) {
  return <Auth onAuthSuccess={setLoggedInUser} />;
}

  return (
    <div className="app">

      {/* Navbar */}
      <nav className="navbar">
        <h1>ShopEase</h1>

        <div className="nav-links">
          <a href="#">Home</a>
          <a href="#products">Products</a>

          <span>Welcome, {loggedInUser.name}</span>

          <button
            onClick={() => {
              setShowOrders(!showOrders);
              setShowCart(false);
            }}
          >
            My Orders 📦
          </button>

          <button onClick={() => setShowCart(!showCart)}>
            Cart 🛒 ({totalItems})
          </button>

          <button
            onClick={() => {
              sessionStorage.removeItem("shopease_token");
              sessionStorage.removeItem("shopease_user");
              setLoggedInUser(null);
            }}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <h2>Discover Your Style</h2>
        <p>Find amazing products at amazing prices.</p>

        <a href="#products">
          <button>Shop Now</button>
        </a>
      </section>

      {/* Shopping Cart */}
      {showCart && (
        <section className="cart-section">
          <h2>Your Shopping Cart</h2>

          {cart.length === 0 ? (
            <p>Your cart is empty!</p>
          ) : (
            <>
              {cart.map((item) => (
                <div className="cart-item" key={item._id}>
                  <div>
                    <h3>{item.name}</h3>
                    <p>
                      ₹{item.price} × {item.quantity}
                    </p>
                  </div>

                  <div className="quantity-controls">
                    <button
                      onClick={() =>
                        changeQuantity(item._id, -1)
                      }
                    >
                      -
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() =>
                        changeQuantity(item._id, 1)
                      }
                    >
                      +
                    </button>

                    <button
                      onClick={() =>
                        removeFromCart(item._id)
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              <h3>Total: ₹{totalPrice}</h3>

              <button
                onClick={() => setShowCheckout(true)}
              >
                Proceed to Checkout
              </button>
            </>
          )}
        </section>
      )}

      {/* Checkout Section */}
      {showCheckout && (
        <section className="checkout-section">
          <h2>Checkout</h2>

          <form onSubmit={placeOrder}>
            <label>Customer Name</label>

            <input
              type="text"
              value={customerName}
              onChange={(e) =>
                setCustomerName(e.target.value)
              }
              placeholder="Enter your name"
              required
            />

            <label>Email Address</label>

            <input
              type="email"
              value={customerEmail}
              onChange={(e) =>
                setCustomerEmail(e.target.value)
              }
              placeholder="Enter your email"
              required
            />

            <h3>Order Total: ₹{totalPrice}</h3>

            <button
              type="submit"
              disabled={placingOrder}
            >
              {placingOrder
                ? "Placing Order..."
                : "Place Order"}
            </button>

            <button
              type="button"
              onClick={() => setShowCheckout(false)}
            >
              Cancel
            </button>
          </form>
        </section>
      )}

      {/* Order History */}
      {showOrders && (
        <section className="cart-section">
          <h2>My Order History 📦</h2>

          {orders.length === 0 ? (
            <p>No orders found yet!</p>
          ) : (
            orders.map((order) => (
              <div className="cart-item" key={order._id}>
                <div>
                  <h3>Order ID: {order._id}</h3>

                  {order.items.map((item, index) => (
                    <p key={index}>
                      {item.name} × {item.quantity}
                    </p>
                  ))}

                  <h3>Total: ₹{order.totalAmount}</h3>
                  <p>Status: {order.status}</p>

                  <p>
                    Date: {new Date(
                      order.createdAt
                    ).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Order Message */}
      {orderMessage && (
        <p className="order-message">
          {orderMessage}
        </p>
      )}

      {/* Products Section */}
      <section className="products" id="products">
        <h2>Our Products</h2>

        {loading ? (
          <p>Loading products...</p>
        ) : products.length === 0 ? (
          <p>No products available.</p>
        ) : (
          <div className="product-list">
            {products.map((product) => (
              <div className="product" key={product._id}>
                <img
                  src={product.image}
                  alt={product.name}
                />

                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <h3>₹{product.price}</h3>
                <p>Stock: {product.stock}</p>

                <button
                  onClick={() => addToCart(product)}
                  disabled={product.stock <= 0}
                >
                  Add to Cart
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer>
        © 2026 ShopEase. All rights reserved.
      </footer>

    </div>
  );
}

export default App;
