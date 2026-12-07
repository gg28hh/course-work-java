import { CartProvider } from '../context/CartProvider';
import { UserProvider } from '../context/UserProvider';

export default function TestProviders({ children }) {
  return (
    <UserProvider>
      <CartProvider>{children}</CartProvider>
    </UserProvider>
  );
}
