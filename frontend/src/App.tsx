import { StoreProvider } from './state/store';
import { ThemeProvider } from './state/themeContext';
import { Layout } from './components/Layout';

export function App() {
  return (
    <ThemeProvider>
      <StoreProvider>
        <Layout />
      </StoreProvider>
    </ThemeProvider>
  );
}
