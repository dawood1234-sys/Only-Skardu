import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const RequireGuest = ({ children }) => {
  const { user } = useAuth();
  if (user) {
    return <Navigate to={["admin", "superAdmin"].includes(user.role) ? "/admin" : "/"} replace />;
  }
  return children;
};

export default RequireGuest;
