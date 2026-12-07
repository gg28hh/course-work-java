import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './AppRoutes';
import { UserProvider } from './context/UserProvider';

export default function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </UserProvider>
  );
}
