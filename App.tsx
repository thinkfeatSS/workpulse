import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/components/ThemeProvider';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { useSettingsStore } from './src/features/settings/store/settingsStore';
import { RootNavigator } from './src/app/navigation/RootNavigator';

const StatusBarController: React.FC = () => {
  const isDarkMode = useSettingsStore(s => s.isDarkMode);
  return (
    <StatusBar
      barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      backgroundColor="transparent"
      translucent
    />
  );
};

function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <StatusBarController />
          <RootNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

export default App;
