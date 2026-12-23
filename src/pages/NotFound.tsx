import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="flex justify-center px-4 pb-24 pt-44">
      <div className="text-center">
        <h1 className="mb-4 font-display text-8xl font-semibold text-[#ffb45c]">
          404
        </h1>
        <p className="mb-8 text-xl text-sand-300">
          Oops! The page you're looking for doesn't exist.
        </p>
        <Link
          to="/"
          className="pixel-btn pixel-btn-go"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          Return to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
