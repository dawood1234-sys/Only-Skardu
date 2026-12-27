import { useEffect, useMemo, useState } from "react";
import { CartContext } from "./cartContextBase";
import { useAuth } from "./useAuth";
import api from "../api/axios";

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCart = async () => {
      if (!user) {
        setItems([]);
        return;
      }
      setLoading(true);
      try {
        const { data } = await api.get("/cart");
        setItems(data.cart.items || []);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load your cart.");
      } finally {
        setLoading(false);
      }
    };
    fetchCart();
  }, [user]);

  const refreshCart = async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get("/cart");
      setItems(data.cart.items || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load your cart.");
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId, quantity = 1) => {
    const { data } = await api.post("/cart/add", { productId, quantity });
    setError("");
    setItems(data.cart.items || []);
  };

  const updateQty = async (productId, quantity) => {
    const { data } = await api.put(`/cart/update/${productId}`, { quantity });
    setError("");
    setItems(data.cart.items || []);
  };

  const removeItem = async (productId) => {
    const { data } = await api.delete(`/cart/remove/${productId}`);
    setError("");
    setItems(data.cart.items || []);
  };

  const clearCart = async () => {
    await api.delete("/cart/clear");
    setError("");
    setItems([]);
  };

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + (item.product?.discountPrice ?? item.product?.price ?? 0) * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{ items, loading, error, itemCount, subtotal, addToCart, updateQty, removeItem, clearCart, refreshCart }}
    >
      {children}
    </CartContext.Provider>
  );
};
