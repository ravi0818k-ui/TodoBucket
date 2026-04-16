import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from './RootNavigator';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToHome() {
  if (navigationRef.isReady()) {
    // Navigate to MainTabs, then to the Home tab inside it
    navigationRef.navigate('MainTabs');
  }
}
