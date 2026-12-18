
import { Navigate, useParams } from "react-router-dom";

function Pain() {
  const { secret } = useParams();

  const hasAccess =
    !!secret &&
    sessionStorage.getItem("PainAccess") === secret;

  if (!hasAccess) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen w-full bg-black"></div>
  );
}

export default Pain;
