import { useLocation } from 'react-router-dom';
import LoginPortalView from '../../components/auth/LoginPortalView';

export default function LoginPage() {
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';
  const mode = from.startsWith('/admin') ? 'admin' : 'customer';

  return <LoginPortalView mode={mode} />;
}
